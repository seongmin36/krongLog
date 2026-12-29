// 사용법: 커밋 전 lefthook(pre-commit)이 자동으로 실행합니다.
// src/lib/resume.ts를 커밋하면 public/resume/resume.pdf도 같은 커밋에 있어야 합니다.
// PDF를 바꾸면 src/lib/resume-file.ts의 RESUME_PDF_UPDATED 날짜도 바꿉니다.
// 직접 실행하면 지금 staged된 파일을 검사합니다: node scripts/check-resume-pdf.mjs
import { execFileSync } from "node:child_process";

const RESUME_TS = "src/lib/resume.ts";
const RESUME_PDF = "public/resume/resume.pdf";
const RESUME_FILE = "src/lib/resume-file.ts";

const staged = execFileSync("git", ["diff", "--cached", "--name-only"], {
  encoding: "utf8",
})
  .split("\n")
  .filter(Boolean);

if (staged.includes(RESUME_TS) && !staged.includes(RESUME_PDF)) {
  console.error(
    [
      "이력서 커밋 검사 실패: src/lib/resume.ts는 staged되었지만 public/resume/resume.pdf는 staged되지 않았습니다.",
      "PDF 원본(~/Downloads/이력서 관련 문서/조성민_Frontend_이력서.pdf)을 public/resume/resume.pdf로 복사한 뒤 같은 커밋에 넣어 주세요.",
      "PDF를 바꾼 경우 src/lib/resume-file.ts의 RESUME_PDF_UPDATED 날짜도 바꿔 주세요.",
    ].join("\n"),
  );
  process.exit(1);
}

if (staged.includes(RESUME_PDF) && !staged.includes(RESUME_FILE)) {
  console.warn(
    [
      "이력서 커밋 경고: public/resume/resume.pdf는 staged되었지만 src/lib/resume-file.ts는 staged되지 않았습니다.",
      "PDF를 바꿨다면 src/lib/resume-file.ts의 RESUME_PDF_UPDATED 날짜도 바꿔 주세요.",
    ].join("\n"),
  );
}
