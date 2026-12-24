import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const CONTENT_DIR = fileURLToPath(
  new URL("../src/content/post", import.meta.url),
);

// frontmatter 블록 안의 date·updatedDate 줄만 읽는다
function readFrontmatterFields(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};

  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^(date|updatedDate):\s*(.+?)\s*$/);
    if (field) fields[field[1]] = field[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  return fields;
}

function toDate(value, file) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`날짜를 읽을 수 없습니다: ${file} (${value})`);
  }
  return date;
}

function listMarkdownFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listMarkdownFiles(path);
    return /\.mdx?$/.test(entry.name) ? [path] : [];
  });
}

// glob loader와 같은 규칙: 확장자를 뺀 상대 경로가 id
function readEntries(collectionDir) {
  return listMarkdownFiles(collectionDir).map((path) => {
    const id = relative(collectionDir, path)
      .replace(/\.mdx?$/, "")
      .split(sep)
      .join("/");
    const fields = readFrontmatterFields(readFileSync(path, "utf8"));
    if (!fields.date) throw new Error(`date 없음: ${path}`);

    return {
      id,
      date: toDate(fields.date, path),
      updatedDate: fields.updatedDate
        ? toDate(fields.updatedDate, path)
        : undefined,
    };
  });
}

function maxDate(dates) {
  return new Date(Math.max(...dates));
}

// 순수 계산: 파일을 읽지 않고 입력 목록만 사용
export function buildLastmod({ blogs, archive }) {
  const blogMap = new Map(
    blogs.map((post) => [post.id, post.updatedDate ?? post.date]),
  );
  const archiveMap = new Map(archive.map((entry) => [entry.id, entry.date]));
  const blogsMax = maxDate(blogMap.values());
  const archiveMax = maxDate(archiveMap.values());

  return {
    blogs: blogMap,
    archive: archiveMap,
    blogsMax,
    archiveMax,
    homeMax: maxDate([blogsMax, archiveMax]),
  };
}

export function loadSitemapLastmod() {
  return buildLastmod({
    blogs: readEntries(join(CONTENT_DIR, "blog")),
    archive: readEntries(join(CONTENT_DIR, "archive")),
  });
}
