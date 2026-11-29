/**
 * 단일 진입점: 문자 스캔 → public/fonts/subset-chars.txt → pyftsubset 4종 실행
 *
 * 필요: fonttools 설치 후 PATH에 pyftsubset (woff2 출력에는 brotli도 필요)
 * 원본: public/fonts/source/<이름>.woff2 → .ttf → .otf 순으로 첫 번째 파일을 쓴다 (README 참고)
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  generateFontSubsetCharsFile,
  REPO_ROOT,
  SUBSET_CHARS_FILE,
} from "./generate-font-subset-text.mjs";

const SOURCE_EXTENSIONS = [".woff2", ".ttf", ".otf"];

const FONT_JOBS = [
  [
    "public/fonts/source/KakaoBigSans-Regular",
    "public/fonts/KakaoBigSans-Regular.subset.woff2",
  ],
  [
    "public/fonts/source/KakaoBigSans-Bold",
    "public/fonts/KakaoBigSans-Bold.subset.woff2",
  ],
  [
    "public/fonts/source/KakaoBigSans-ExtraBold",
    "public/fonts/KakaoBigSans-ExtraBold.subset.woff2",
  ],
  [
    "public/fonts/source/KakaoSmallSans-Light",
    "public/fonts/KakaoSmallSans-Light.subset.woff2",
  ],
];

function resolveFromRoot(p) {
  return path.join(REPO_ROOT, p);
}

/** 확장자 우선순위대로 같은 이름의 원본을 찾고, 없으면 null을 반환한다. */
function findSourceFont(baseRel) {
  for (const ext of SOURCE_EXTENSIONS) {
    const abs = resolveFromRoot(baseRel + ext);
    if (existsSync(abs)) return abs;
  }
  return null;
}

async function main() {
  await generateFontSubsetCharsFile();

  const textFile = SUBSET_CHARS_FILE;
  const textRel = path.relative(REPO_ROOT, textFile);

  for (const [baseRel, outputRel] of FONT_JOBS) {
    const outputAbs = resolveFromRoot(outputRel);
    const inputAbs = findSourceFont(baseRel);

    if (!inputAbs) {
      console.error(
        `\n[font] 원본 폰트가 없습니다:\n  ${baseRel}{${SOURCE_EXTENSIONS.join(",")}}\n\n` +
          `public/fonts/source/README.md 를 읽고, 카카오에서 받은 전체 글자가 담긴 원본 폰트를 해당 이름으로 두세요.`,
      );
      process.exit(1);
    }

    const inputRel = path.relative(REPO_ROOT, inputAbs);
    console.log(`[font] pyftsubset ← ${inputRel}`);
    const r = spawnSync(
      "pyftsubset",
      [
        inputAbs,
        `--text-file=${textFile}`,
        "--flavor=woff2",
        `--output-file=${outputAbs}`,
      ],
      {
        cwd: REPO_ROOT,
        stdio: "inherit",
        encoding: "utf8",
      },
    );

    if (r.status !== 0 && r.status !== null) {
      console.error(
        "[font] pyftsubset 실패 (fonttools 미설치이거나 명령 오류일 수 있습니다)",
      );
      process.exit(r.status);
    }

    console.log(`[font]   → ${outputRel}`);
  }

  console.log(`[font] 완료 (--text-file=${textRel})`);
}

await main();
