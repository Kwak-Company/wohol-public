# Step 0 — guide-pages-and-sources

## 읽을 자료

`docs/기획/PRD.md`의 "다음 범위", `docs/기획/proposals/PRD-tips-guides.md`, `docs/개발/adr/0013-guide-content-in-repo.md`, `docs/sources/README.md`, `apps/web/AGENTS.md`, `docs/개발/frontend/UI_GUIDE.md`, `apps/web/app/site-shell.tsx`, `apps/web/app/layout.tsx`.

## 작업

1. `apps/web/content/guides/<slug>.md` 가이드 파일 형식을 만든다. 파일 머리(frontmatter)에는 아래 값을 둔다.
   - `title`, `description`, `category`(visa, housing, work 중 하나), `publishedOn`
   - `sources` 목록. 각 항목: `title`, `url`, `pageUpdatedOn`(없으면 null), `checkedOn`
2. Markdown 해석 라이브러리를 고르고, 고른 이유를 ADR-013에 추가한다.
3. 빌드 시점에 가이드 파일을 읽는 로더를 만든다. 필수 값이 없거나 `sources`가 비어 있으면 빌드가 실패해야 한다.
4. `apps/web/package.json`에 `check:guides` 스크립트를 추가한다. 이 스크립트는 모든 가이드 파일의 필수 값과 근거 목록을 검사하고, 문제가 있으면 0이 아닌 종료 코드로 끝난다.
5. 페이지 두 개를 만든다. 둘 다 `SiteShell`과 기존 디자인 언어를 따른다.
   - `/guides` 목록: 카테고리, 제목, 한 줄 요약, 마지막 확인일
   - `/guides/[slug]` 상세
     - 정적 생성(SSG)으로 만들고, 공개 HTML에 본문이 그대로 들어가야 한다.
     - 페이지별 `title`과 `description` metadata를 둔다.
6. 상세 하단에 "이 글의 근거" 영역을 만든다.
   - 출처 제목과 링크, 페이지 갱신일, 확인일을 보여준다.
   - 가장 오래된 확인일이 빌드 날짜 기준 30일을 넘으면 "최근 확인 전" 표시를 한다.
   - 고지 문구: "참고용 정보이며 법률 자문이 아닙니다. 공식 안내를 확인하세요."
7. 상단 메뉴(`site-shell.tsx`)에 "꿀팁 가이드" 링크를 추가한다.
8. `docs/개발/frontend/README.md`에 가이드 화면과 검색 노출 요구사항을 기록한다.
9. 동작 확인용 예시 가이드 1개를 둔다. Step 1에서 실제 글로 바꾼다.
10. 모바일(700px 이하)과 데스크톱에서 화면을 확인한다.

## 완료 조건

- `pnpm --filter web lint`, `pnpm --filter web build`가 종료 코드 0이다.
- 빌드 결과물의 `/guides/<예시 slug>` HTML에 본문 문장과 근거 링크가 들어 있다.
- 근거가 빠진 가이드 파일을 일부러 넣으면 `check:guides`가 실패한다. 확인 후 그 파일은 지운다.
