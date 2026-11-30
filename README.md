# KrongLog

A static blog built with Astro, sharing notes on web development, open source, and backend study.

웹 개발, 오픈소스, 백엔드 공부를 기록하는 블로그입니다.

[KrongLog 블로그 바로가기](https://blog.kronglog.dev)

![KrongLog 홈 화면 (라이트 모드, 다크 모드)](docs/images/readme/home.png)

## 블로그 소개

| 구분 | 위치 | 내용 |
| --- | --- | --- |
| 블로그 글 | `/blogs` | 기술 글, 오픈소스 기여 기록, 회고 |
| 아카이브 | `/archive` | 짧은 글 |
| 알고리즘 회고 | `/blogs` | 첫 태그가 `알고리즘`인 주간 회고 |
| 소개 | `/about`, `/about/resume` | 소개, 이력서 |
| RSS | `/rss.xml` | 전체 글 피드 |

| 글 상세 | 전체 글 (태그 필터) |
| --- | --- |
| ![글 상세 화면](docs/images/readme/post.png) | ![전체 글 화면](docs/images/readme/blogs.png) |

### 대표 글

- [블로그 폰트 최적화 — 11,172자의 무게 '줄이기'](https://blog.kronglog.dev/blogs/blog-font-optimization/)
- [useSearchParams() 훅 없이 Query Parameter 구현하기](https://blog.kronglog.dev/blogs/query-parameter-without-hook/)
- [Fedify #951 : failure 벤치마크 Flaky Test와 가상 시계로 고치기](https://blog.kronglog.dev/blogs/fedify-flaky-failure-runner-test/)
- [HTTP 콘텐츠 협상과 Vary 헤더](https://blog.kronglog.dev/blogs/http-content-negotiation/)
- [2026 오픈소스 컨트리뷰션 아카데미(OSSCA) 참여 후기 및 발대식](https://blog.kronglog.dev/blogs/2026-ossca-participation/)

## 기술 스택

Astro 7 · TypeScript · Tailwind CSS v4 · MDX · React(일부 컴포넌트만) · Vercel

- 폰트 subset: 블로그에 쓰는 한글만 남겨 폰트 용량을 84.5% 줄였습니다(도입 당시 기준 1,241,000 B → 192,216 B).
- 다크 모드: 페이지가 그려지기 전에 저장된 테마를 적용해 화면이 깜빡이지 않습니다.
- 이미지: `astro:assets`로 크기별 이미지를 만들어 내보냅니다.

폴더 구조와 세부 규칙은 [CLAUDE.md](CLAUDE.md)에 있습니다.

## AI와 함께 개발하는 방식

이 블로그는 Claude Code와 함께 만듭니다. AI는 구현과 검증을 맡고, 커밋·푸시·머지와 최종 판단은 사람이 합니다.

### 규칙 문서

Claude Code는 세션을 시작할 때 [CLAUDE.md](CLAUDE.md)를 자동으로 읽습니다. 아래 문서는 `CLAUDE.md`가 가리키며, 관련 작업을 할 때 읽습니다.

- [docs/conventions/file-structure.md](docs/conventions/file-structure.md): 파일 위치와 역할 분리 기준
- [docs/conventions/quality-checks.md](docs/conventions/quality-checks.md): 커밋 전 훅과 CI 검사 흐름
- [docs/conventions/style-tokens.md](docs/conventions/style-tokens.md): 스타일 토큰 규칙
- [docs/templates/](docs/templates/): 글 종류별 작성 템플릿
- [docs/ai/writing/style-guide.md](docs/ai/writing/style-guide.md): 블로그 문체 기준과 글 작성 흐름

### 하네스

하네스는 AI 한 명에게 모든 일을 맡기지 않고, 역할이 다른 에이전트 여러 명을 정해진 순서로 실행하는 작업 구조입니다. 각 에이전트는 자기 역할의 프롬프트만 받고, 결과를 정해진 YAML 형식으로 다음 에이전트에게 넘깁니다.

역할은 프로젝트 서브에이전트 파일(`.claude/agents/`)로 정의합니다. 파일 앞부분의 설정으로 역할마다 모델과 쓸 수 있는 도구를 정합니다. 예를 들어 기획자와 QA 리드는 Edit·Write 도구를 막아 파일을 고치지 못하게 합니다.

| 역할 | 모델 | 맡는 일 | 하지 않는 일 |
| --- | --- | --- | --- |
| 수석 기획자 ([planner.md](.claude/agents/planner.md)) | Claude Sonnet | 요청을 step으로 나누고, step마다 검증 조건(verify)을 정합니다. | 직접 코드를 쓰지 않습니다. 측정할 수 없는 기준을 두지 않습니다. |
| 시니어 개발자 ([worker.md](.claude/agents/worker.md)) | Claude Haiku | 기획서의 step을 순서대로 실행하고, 각 step의 verify를 통과시킵니다. | 기획서에 없는 기능을 넣지 않습니다. 인접 코드를 고치지 않습니다. |
| QA 리드 ([reviewer.md](.claude/agents/reviewer.md)) | Claude Sonnet | 성공 기준과 개발자의 검증 결과를 하나씩 대조해 승인하거나 반려합니다. | 직접 수정하지 않습니다. 증거 없이 승인하지 않습니다. |
| 오피서 ([officer.md](.claude/agents/officer.md), 선택) | - | 기록이 필요할 때만, 승인된 작업을 노션에 남깁니다. | 판단하거나 수정하지 않습니다. |

모델은 Claude Code의 `sonnet`, `haiku` 별칭으로 지정합니다. 별칭은 그 시점의 최신 Sonnet, Haiku 모델을 가리킵니다.

```mermaid
flowchart TD
  A["사용자 요청"] --> B["수석 기획자: 기획서와 검증 조건 작성"]
  B --> C["시니어 개발자: step 구현과 verify"]
  C --> D["QA 리드: 검증 기준 대조"]
  D -->|needs_rework| B
  D -->|needs_rework| C
  D -->|approved| F["사람이 검토 후 커밋"]
  D -.->|"approved, 기록이 필요할 때"| E["오피서: 노션 기록 (선택)"]
  E -.-> F
```

역할을 나눈 이유는 세 가지입니다.

- 만든 쪽이 스스로 검사하지 않게 합니다. 검사는 QA 리드가 따로 합니다.
- 증거 없는 완료 보고를 막습니다. 승인하려면 명령 결과나 파일 위치가 있어야 합니다.
- 기획서 밖의 변경을 막습니다. 개발자는 기획서의 step만 실행합니다.

하네스는 사람과 대화하는 Claude Code 메인 세션이 실행합니다. 메인 세션은 각 역할에 작업을 넘기고 결과를 모아 사람에게 보고합니다. 오타나 문구처럼 작은 수정, QA 리드가 짚은 문제를 바로 고치는 일은 메인 세션이 직접 하기도 합니다. 이때는 하네스를 거치지 않았다는 사실을 사람에게 함께 알립니다.

개발자만 Haiku를 쓰는 것은 의도한 선택입니다. 무엇을 만들지와 어떻게 확인할지는 Sonnet인 기획자와 QA 리드가 정하므로, 개발자는 정해진 step을 실행하기만 하면 됩니다. 판단이 필요한 앞뒤 단계에 더 높은 모델을 두고, 작업량이 가장 많은 구현 단계에서 비용을 줄였습니다.

### 최근 사례: Windows 한글 깨짐 (#128)

이 README를 쓰는 시점(2026년 11월)에 가장 최근에 하네스로 처리한 작업입니다.

- 문제: Windows에서 아카이브 페이지의 "끄적끄적" 중 "끄"처럼 일부 한글이 깨졌습니다.
- 원인: subset 폰트를 오래 다시 만들지 않아, 그 사이 글에 새로 쓴 한글 159자가 폰트에 없었습니다.
- 처리: subset 폰트를 다시 만들고, 저장소의 한글이 폰트에 모두 있는지 검사하는 `pnpm font:check`를 CI에 넣었습니다. 이 검사는 수정 전 폰트에서 실패하고, 수정 후 폰트에서 통과하는 것을 확인했습니다.
- QA 리드가 짚은 문제 두 가지(헷갈리는 오류 메시지, 필요 없는 주석 변경)를 고친 뒤 [PR #129](https://github.com/seongmin36/krongLog/pull/129)로 머지했습니다.

<!--
  스크린샷 4 (선택): Windows에서 "끄"가 깨진 화면과 고친 뒤 화면을 나란히
-->

### 스펙, 계획, 구현

큰 작업은 `docs/superpowers/specs/`에 스펙을, `docs/superpowers/plans/`에 구현 계획을 씁니다. 두 문서는 작업 중에만 쓰고, 구현과 검증이 끝나면 지웁니다.

### 자동 검사

커밋 전에는 lefthook이 스테이지된 파일에 `eslint --fix`와 `prettier --write`를 실행합니다([lefthook.yml](lefthook.yml)).

PR을 `main`에 올리면 CI가 아래 순서로 실행하고, 하나라도 실패하면 멈춥니다([ci.yml](.github/workflows/ci.yml)).

`pnpm lint` → `pnpm format:check` → `pnpm typecheck` → `pnpm build` → `pnpm verify:build` → `pnpm font:check`

### 지키는 규칙

- 공식 문서를 인용할 때는 URL과 위치를 함께 적습니다.
- 확인하지 못한 부분은 "확인 안 됨"으로 표시합니다.
- 브라우저 자동화는 사람이 요청할 때만 씁니다.

## 로컬에서 실행하기

Node.js 22 이상과 pnpm 10이 필요합니다.

| 명령어 | 설명 |
| --- | --- |
| `pnpm install` | 의존성을 설치합니다. lefthook도 함께 설치됩니다. |
| `pnpm dev` | 개발 서버를 실행합니다 (`localhost:4321`). |
| `pnpm build` | `dist/`에 빌드합니다. `raw-videos/` 폴더가 있을 때만 ffmpeg가 필요합니다. |
| `pnpm preview` | 빌드 결과물을 로컬에서 미리 봅니다. |
| `pnpm check` | lint, format:check, typecheck를 한 번에 실행합니다. |
| `pnpm font:subset` | 원본 폰트에서 subset 폰트를 다시 만듭니다. `pyftsubset`(fonttools)이 필요합니다. |
| `pnpm font:check` | 저장소의 한글이 subset 폰트에 모두 있는지 검사합니다. |
| `pnpm writing:check` | 글의 해요체, 쉬운 말 금지어, 옛 공식을 검사합니다. 파일을 주지 않으면 2026년 8월 이후 글을 검사합니다. |

## 글 작성 방식

주제, 초안, 최종 문장은 사람이 씁니다. 노션에 쓴 초안을 템플릿에 맞춰 MDX로 옮긴 뒤, 아래 순서로 확인합니다. 위의 하네스는 코드 작업에만 쓰고, 글은 거치지 않습니다.

1. 서식 정리([formatter](.claude/agents/formatter.md)): frontmatter, 줄바꿈, 강조 서식만 정리하고 문장은 바꾸지 않습니다. 바뀐 내용은 사람이 `git diff`로 확인합니다.
2. 톤 감수([editor](.claude/agents/editor.md)): [문체 가이드](docs/ai/writing/style-guide.md)와 기준 글을 보고 문장별 제안만 냅니다. 파일을 고칠 권한이 없고, 사람이 고른 제안만 적용합니다.
3. 규칙 검사(`pnpm writing:check`): AI가 아닌 스크립트로 해요체, 금지어, 옛 마무리 공식을 찾습니다.

AI끼리 서로 고치는 반복은 두지 않습니다. 겪지 않은 경험을 지어낼 수 있기 때문입니다.

| 글 종류 | 템플릿 | 정해 둔 것 |
| --- | --- | --- |
| 블로그 글 | [blog-template.md](docs/templates/blog-template.md) | frontmatter와 태그 순서, 도입부, 제목 단계, 형광펜·줄바꿈 규칙, 표·코드·이미지·동영상, 실험 섹션, 출처 카드, 후기, 톤, 금지 사항 |
| 알고리즘 회고 | [algorithm-post-template.md](docs/templates/algorithm-post-template.md) | 고정 도입문, 문제 한눈에 보기 표, 문제를 주제별로 묶기, 풀이 전 생각 → 구현 → 리뷰어 피드백, 용어 설명 기준 |
| 아카이브 | [archive-template.md](docs/templates/archive-template.md) | frontmatter, 구분선, 본문 서식, 주제별 아이콘, 링크, 목록 카드 |
