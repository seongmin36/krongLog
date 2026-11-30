/**
 * 블로그 글 문체 검사. 해요체, 쉬운 말 치환표의 금지어, 2~7월 옛 마무리 공식을 찾는다.
 *
 * 사용법:
 *   pnpm writing:check                 2026-08-01 이후 블로그 글 전부 검사
 *   pnpm writing:check <파일 경로...>  지정한 파일만 검사 (날짜 필터 없음)
 *
 * frontmatter, import 줄, 코드 펜스 안, 인라인 코드는 검사하지 않는다.
 * 글은 고치지 않는다. 위반이 있으면 파일:줄 형식으로 출력하고 exit 1 한다.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const CUTOFF_DATE = "2026-08-01";
const BLOG_DIR = "src/content/post/blog";
const EVENT_TAG = "2026 우아콘";
const PREVIEW_LENGTH = 60;

/** @type {{ name: string, pattern: RegExp, message: string, casual?: boolean }[]} */
const RULES = [
  {
    name: "해요체",
    pattern:
      /(?:어요|해요|예요|에요|네요|군요|죠|는데요)(?=\s*(?:[.!?]|$|<br))/,
    message: "문장 끝을 합쇼체(~습니다, ~합니다)로 고칩니다",
    casual: true,
  },
  {
    name: "치환표 금지어",
    pattern:
      /안내합니다|안내드|손보았|손봤|셈입니다|짚고|인 이상|합집합|나머지 항/,
    message: "docs/ai/writing/style-guide.md 치환표의 쉬운 말로 바꿉니다",
  },
  {
    name: "와닿았습니다",
    pattern: /와닿았|와닿는|확실해졌/,
    message: "요약 문장 대신 겪은 일이나 다음 행동을 씁니다",
  },
  {
    name: "굵은 결과 라벨",
    pattern: /\*\*결과\*\*\s*:/,
    message: "굵은 라벨 대신 '결과적으로 ~했습니다' 문장으로 씁니다",
  },
  {
    name: "다음 글 예고 공식",
    pattern: /다음 글에서는.*예정/,
    message: "다음 글 예고는 실제로 정해졌을 때만 1문장으로 씁니다",
  },
  {
    name: "추상 결론",
    pattern: /근본적인 해결에 가깝/,
    message: "평가하는 결론 대신 겪은 일과 다음 행동을 씁니다",
  },
];

/**
 * 파일 맨 앞의 frontmatter를 읽는다. date, tags 한 줄씩 정규식으로 꺼낸다.
 *
 * @param {string[]} lines 파일 줄 배열
 * @returns {{ meta: { date?: string, tags?: string[] }, end: number }} end는 닫는 `---`의 줄 index, frontmatter가 없으면 -1
 */
function parseFrontmatter(lines) {
  if (lines[0]?.trim() !== "---") return { meta: {}, end: -1 };

  const end = lines.findIndex(
    (line, index) => index > 0 && line.trim() === "---",
  );
  if (end === -1) return { meta: {}, end: -1 };

  const meta = {};
  for (const line of lines.slice(1, end)) {
    const dateMatch = line.match(/^date:\s*["']?([^"'\s]+)["']?\s*$/);
    if (dateMatch) meta.date = dateMatch[1];

    const tagsMatch = line.match(/^tags:\s*\[(.*)\]\s*$/);
    if (tagsMatch) {
      meta.tags = tagsMatch[1]
        .split(",")
        .map((tag) => tag.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    }
  }
  return { meta, end };
}

/**
 * 파일 하나를 규칙별로 검사한다.
 *
 * @param {string} absPath 검사할 파일의 절대 경로
 * @returns {Promise<{ file: string, line: number, rule: (typeof RULES)[number], raw: string }[]>}
 */
async function checkFile(absPath) {
  const lines = (await readFile(absPath, "utf8")).split(/\r?\n/);
  const { meta, end } = parseFrontmatter(lines);
  const isEventPost = (meta.tags ?? []).includes(EVENT_TAG);
  const relative = path.relative(ROOT, absPath);
  const file = relative.startsWith("..")
    ? absPath
    : relative.split(path.sep).join("/");
  const hits = [];

  let openFence = null;
  for (let index = end + 1; index < lines.length; index++) {
    const raw = lines[index];

    if (openFence) {
      const closeMatch = raw.match(/^\s*(`{3,}|~{3,})\s*$/);
      if (
        closeMatch &&
        closeMatch[1][0] === openFence[0] &&
        closeMatch[1].length >= openFence.length
      ) {
        openFence = null;
      }
      continue;
    }
    const openMatch = raw.match(/^\s*(`{3,}|~{3,})/);
    if (openMatch) {
      openFence = openMatch[1];
      continue;
    }

    if (/^import\s/.test(raw)) continue;

    const text = raw.replace(/`[^`]*`/g, "");
    for (const rule of RULES) {
      if (rule.casual && isEventPost) continue;
      const target = rule.casual ? text.replaceAll("해요체", "") : text;
      if (rule.pattern.test(target)) {
        hits.push({ file, line: index + 1, rule, raw: raw.trim() });
      }
    }
  }
  return hits;
}

/**
 * 인자가 없을 때 검사할 블로그 글 목록. date가 CUTOFF_DATE 이상인 글만 고른다.
 *
 * @returns {Promise<string[]>} 절대 경로 목록
 */
async function collectBlogTargets() {
  const dir = path.join(ROOT, BLOG_DIR);
  const names = (await readdir(dir, { recursive: true }))
    .filter((name) => /\.mdx?$/.test(name))
    .sort();

  const targets = [];
  for (const name of names) {
    const absPath = path.join(dir, name);
    const lines = (await readFile(absPath, "utf8")).split(/\r?\n/);
    const { meta } = parseFrontmatter(lines);
    if (meta.date && meta.date >= CUTOFF_DATE) targets.push(absPath);
  }
  return targets;
}

async function main() {
  const args = process.argv.slice(2);
  const targets =
    args.length > 0
      ? args.map((arg) => path.resolve(process.cwd(), arg))
      : await collectBlogTargets();

  console.log(`[writing] 검사 파일 ${targets.length}개`);

  const allHits = [];
  for (const absPath of targets) {
    allHits.push(...(await checkFile(absPath)));
  }

  if (allHits.length === 0) {
    console.log("[writing] 이상 없음");
    return;
  }

  for (const hit of allHits) {
    console.error(
      `${hit.file}:${hit.line}: ${hit.rule.name}: ${[...hit.raw].slice(0, PREVIEW_LENGTH).join("")}`,
    );
  }

  console.error("\n규칙별 고칠 방향:");
  for (const rule of new Set(allHits.map((hit) => hit.rule))) {
    console.error(`- ${rule.name}: ${rule.message}`);
  }
  console.error(`\n[writing] ${allHits.length}건`);
  process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
