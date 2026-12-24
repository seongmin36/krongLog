---
title: "Trailing Slash를 쓰는 이유"
date: 2026-12-10T12:00:00+09:00
icon: "lucide:code-xml"
tags: ["TIL", "SEO"]
---

---

Trailing Slash?

Trailing Slash는 URL 끝에 ‘/’가 붙는 것을 의미하고, 이는 그냥 단순한 막대기가 아니다.
현재 내가 Astro를 통해 개발한 정적 블로그에서도 trailing slash를 적용 중이다.

그래서 왜 사용할까?

## 1. 정적 파일 및 디렉터리 구조 매핑

위와 같은 정적 사이트 생성기는 각 페이지를 `폴더명/index.html` 형태로 빌드하는 경우가 많다.

- 슬래시가 있을 때(`/about/`) : 웹 서버(Nginx, GitHub Pages, Vercel, S3 등)가 이를 디렉터리로 바로 인식하고, 내부에 있는 `about/index.html` 파일을 즉시 반환한다.
- 슬래시가 없을 때(`/about`) : 서버는 먼저 `about`이라는 확장자 없는 단일 파일을 찾는다. 파일이 없으면 그제야 `about`이라는 폴더를 찾고, 브라우저에게 `/about/`으로 이동하라는 `301` 리다이렉트 응답을 보낸다(Vercel은 `308`을 보낸다).

## 2. 불필요한 리다이렉트 방지

바로 위 내용처럼 슬래시 없는 URL로 요청이 들어와 서버가 리다이렉트를 발생시키면 브라우저와 서버 간 왕복 통신(Round-trip)이 한 번 더 일어난다.
이러면 사용자 입장에서는 페이지 로딩 속도가 미세하게 느려진다.
또한 검색 엔진 봇 입장에서는 크롤링 예산(Crawl Budget)을 불필요하게 소모하게 된다.

## 3. SEO 중복 콘텐츠 방지 (URL 정규화)

검색 엔진은 `https://blog.kronglog.dev/about`과 `https://blog.kronglog.dev/about/`을 서로 다른 두 개의 페이지로 인식한다(경로가 없는 루트 주소는 슬래시가 있든 없든 같은 주소로 본다).
두 URL 모두 동일한 콘텐츠를 보여주면 중복 페이지로 간주되어 SEO 점수가 분산될 수 있다.
정적 호스팅 환경의 기본 동작(`/post/`로 리다이렉트)에 맞춰 처음부터 내부 링크, 사이트맵(`sitemap.xml`), Canonical 태그를 모두 트레일링 슬래시가 붙은 형태로 통일하는 것이 관리상 안전하다.

## 4. 상대 경로 참조 오류 방지

HTML 문서 내에서 이미지나 CSS 등을 상대 경로(`./image.png`)로 불러올 때 trailing slash 여부에 따라 기준 위치가 달라진다.

- `/blog/post/`에서 `./image.png`를 찾으면 `/blog/post/image.png`를 가리킨다.
- `/blog/post`에서 `./image.png`를 찾으면 상위 폴더인 `/blog/image.png`를 가리켜 리소스 깨짐 현상이 발생할 수 있다.

따라서 Cloudflare Pages나 Netlify처럼 슬래시 없는 URL을 깔끔하게 매핑해 주는 호스팅을 쓰는 게 아니라면, 전통적인 정적 파일 방식에 맞춰서 `/post/` 형태로 통일하는 것이 리다이렉트와 경로 오류를 피하는 가장 안전한 표준이다.
