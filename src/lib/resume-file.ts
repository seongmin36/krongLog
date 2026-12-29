import { statSync } from "node:fs";
import path from "node:path";

export const RESUME_PDF_HREF = "/resume/resume.pdf";

// 다운로드할 때 쓰는 파일 이름
export const RESUME_PDF_NAME = "조성민_Frontend_이력서.pdf";

// PDF를 바꾸면 이 날짜도 함께 바꾼다
export const RESUME_PDF_UPDATED = "2026.12.29";

// 빌드 시점의 PDF 크기 (KB, 올림). 파일이 없으면 undefined
const resumePdfPath = path.resolve("public/resume/resume.pdf");
const resumePdfBytes = (() => {
  try {
    return statSync(resumePdfPath).size;
  } catch {
    return undefined;
  }
})();

export const RESUME_PDF_SIZE_LABEL =
  resumePdfBytes === undefined
    ? undefined
    : `${Math.ceil(resumePdfBytes / 1024)}KB`;
