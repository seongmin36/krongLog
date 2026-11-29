/**
 * 한글 완성형 글리프 검사. 저장소에 쓰인 한글 글자가 public/fonts/*.subset.woff2 에 모두 있는지 확인한다.
 *
 * 빠진 글자가 있으면 파일별 개수와 글자 목록을 출력하고 exit 1 한다.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { create } from "fontkitten";
import { collectRepoChars, REPO_ROOT } from "./generate-font-subset-text.mjs";

const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;
const MAX_LISTED = 50;
const FONT_DIR = path.join(REPO_ROOT, "public", "fonts");
const SUBSET_SUFFIX = ".subset.woff2";

function isHangul(cp) {
  return cp >= HANGUL_START && cp <= HANGUL_END;
}

async function listSubsetFonts() {
  const entries = await fs.readdir(FONT_DIR);
  return entries.filter((name) => name.endsWith(SUBSET_SUFFIX)).sort();
}

async function main() {
  const repoChars = await collectRepoChars();
  const hangulCodePoints = [...repoChars]
    .map((ch) => ch.codePointAt(0))
    .filter(isHangul)
    .sort((a, b) => a - b);

  const fontFiles = await listSubsetFonts();
  if (fontFiles.length === 0) {
    console.error(
      `\n[font] subset 폰트가 없습니다: public/fonts/*${SUBSET_SUFFIX}\n` +
        `pnpm font:subset 을 실행하세요.`,
    );
    process.exit(1);
  }

  let failed = false;
  for (const name of fontFiles) {
    const buffer = await fs.readFile(path.join(FONT_DIR, name));
    const font = create(buffer);
    const missing = hangulCodePoints.filter(
      (cp) => !font.hasGlyphForCodePoint(cp),
    );
    if (missing.length === 0) continue;

    failed = true;
    const listed = missing
      .slice(0, MAX_LISTED)
      .map((cp) => String.fromCodePoint(cp))
      .join("");
    const more =
      missing.length > MAX_LISTED
        ? ` ... 외 ${missing.length - MAX_LISTED}자`
        : "";
    console.error(
      `[font] ${name}: ${missing.length}자 누락\n  ${listed}${more}`,
    );
  }

  if (failed) {
    console.error(
      `\n[font] 글리프가 빠진 subset 폰트가 있습니다.\n` +
        `해결: pnpm font:subset 을 실행해 subset을 다시 만듭니다.\n` +
        `원본이 없으면 public/fonts/source/README.md 를 읽고 원본 폰트를 먼저 준비합니다.`,
    );
    process.exit(1);
  }

  console.log(
    `폰트 글리프 검사 통과 (${hangulCodePoints.length}자, ${fontFiles.length}개 파일)`,
  );
}

await main();
