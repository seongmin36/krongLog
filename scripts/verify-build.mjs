import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const DIST = "dist";
const MIN_PAGES = 90;
const REQUIRED = [
  "index.html",
  "blogs/index.html",
  "archive/index.html",
  "about/index.html",
  "resume/resume.pdf",
  "rss.xml",
  "sitemap-index.xml",
  "robots.txt",
];

const errors = [];

for (const file of REQUIRED) {
  if (!existsSync(join(DIST, file))) errors.push(`누락: ${file}`);
}

function pages(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return ["_astro", "chunks"].includes(entry.name) ? [] : pages(path);
    }
    return entry.name === "index.html" ? [path] : [];
  });
}

// 인라인 <style> 또는 링크된 CSS 파일에 @view-transition이 있는지 확인
function hasViewTransition(file) {
  const html = readFileSync(file, "utf8");
  const styles = html.match(/<style[^>]*>[\s\S]*?<\/style>/g) ?? [];
  if (styles.some((style) => style.includes("@view-transition"))) return true;

  return [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/g)].some(
    ([tag]) => {
      const href = tag.match(/href="([^"]+)"/)?.[1] ?? "";
      const cssPath = join(DIST, href.replace(/^\//, ""));
      return (
        existsSync(cssPath) &&
        readFileSync(cssPath, "utf8").includes("@view-transition")
      );
    },
  );
}

const files = pages(DIST);
if (files.length < MIN_PAGES) {
  errors.push(`페이지 수 부족: ${files.length} (최소 ${MIN_PAGES})`);
}

const blogDir = join(DIST, "blogs") + sep;
const blogPages = files.filter((file) => file.startsWith(blogDir));
if (blogPages.length < 2) {
  errors.push(`blogs 페이지 부족: ${blogPages.length} (목록 + 상세 필요)`);
}

for (const file of files) {
  const html = readFileSync(file, "utf8");
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1].trim();
  if (!title) errors.push(`title 없음: ${file}`);
  if (!/<meta name="description" content="[^"]+"/.test(html)) {
    errors.push(`description 없음: ${file}`);
  }

  // View Transitions는 /blogs 목록·상세에만 있어야 함
  const inBlogs = file.startsWith(blogDir);
  const hasVt = hasViewTransition(file);
  if (inBlogs && !hasVt) errors.push(`@view-transition 없음: ${file}`);
  if (!inBlogs && hasVt) errors.push(`@view-transition 누출: ${file}`);
}

// sitemap-index가 가리키는 sitemap 파일의 <url>을 모은다
function sitemapUrls() {
  const indexFile = join(DIST, "sitemap-index.xml");
  if (!existsSync(indexFile)) return [];

  const locs = readFileSync(indexFile, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g);
  return [...locs].flatMap(([, loc]) => {
    const file = join(DIST, new URL(loc).pathname);
    if (!existsSync(file)) {
      errors.push(`sitemap 누락: ${file}`);
      return [];
    }
    const xml = readFileSync(file, "utf8");
    return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, block]) => ({
      path: new URL(block.match(/<loc>([^<]+)<\/loc>/)[1]).pathname,
      lastmod: block.match(/<lastmod>([^<]*)<\/lastmod>/)?.[1],
    }));
  });
}

const ISO_DATE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const sitemap = sitemapUrls();
const detailUrls = sitemap.filter((url) =>
  /^\/(blogs|archive)\/[^/]+\/$/.test(url.path),
);
for (const url of detailUrls) {
  const valid =
    url.lastmod !== undefined &&
    ISO_DATE.test(url.lastmod) &&
    !Number.isNaN(Date.parse(url.lastmod));
  if (!valid) {
    errors.push(
      `상세 URL lastmod 없음 또는 형식 오류: ${url.path} (${url.lastmod ?? "없음"})`,
    );
  }
}
for (const url of sitemap) {
  if (url.path.startsWith("/about/") && url.lastmod !== undefined) {
    errors.push(`about 페이지에 lastmod 있음: ${url.path}`);
  }
}
const detailPages = files.filter((file) => {
  const parts = relative(DIST, file).split(sep);
  return parts.length === 3 && ["blogs", "archive"].includes(parts[0]);
});
if (detailUrls.length !== detailPages.length) {
  errors.push(
    `sitemap 상세 URL 수 불일치: ${detailUrls.length} (상세 페이지 ${detailPages.length})`,
  );
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`빌드 검증 통과 (${files.length}페이지)`);
