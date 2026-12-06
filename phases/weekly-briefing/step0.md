# Step 0 — briefing-pages

## 읽을 자료

`docs/기획/proposals/PRD-weekly-briefing.md`(전체), `docs/개발/adr/0017-weekly-briefing-content.md`, `docs/개발/adr/0013-guide-content-in-repo.md`, `docs/개발/adr/0010-ga4-web-analytics.md`, `docs/sources/README.md`, `apps/web/AGENTS.md`, `docs/개발/frontend/UI_GUIDE.md`, `docs/개발/frontend/README.md`.

참고 코드: `apps/web/lib/guides.ts`, `apps/web/scripts/check-guides.mts`, `apps/web/app/guides/`(목록·상세·근거 영역·CSS), `apps/web/lib/analytics.ts`, `apps/web/app/nav-menu.tsx`, `apps/web/app/site-shell.tsx`, `apps/web/app/page.tsx`, 사이트맵이 있다면 그 파일.

## 작업

1. **파일 형식** `apps/web/content/briefings/<YYYY-MM-DD>.md`(파일 이름 = 주 시작일 = 주소). 파일 머리:
   - `title`(예: 12월 첫째 주 워홀 브리핑), `publishedOn`, `summary`(한 줄, 목록·홈 카드·metadata description에 쓴다)
   - `items` 목록. 각 항목:
     - `tier`: `must` | `life` | `big`
     - `title`, `summary`(1~3문장)
     - `sources`: 1개 이상. 각 `title`, `url`, `pageUpdatedOn`(없으면 null), `checkedOn`, `note`(선택). 가이드의 `GuideSource`와 같은 모양으로 맞춘다.
     - `related`(선택): `{ href, label }`. `href`는 `/`로 시작하는 사이트 내부 경로만 허용한다.
   - `upcoming` 목록(비어도 된다). 각 `date`, `label`, `href`(선택, 내부 경로).
   - 본문(선택): "운영자 한마디". `marked`로 해석한다.
2. **로더** `apps/web/lib/briefings.ts`. 가이드 로더처럼 Next 전용 기능·경로 별칭을 쓰지 않는다. 날짜·텍스트 검증과 출처 검증은 가이드 로더의 함수를 재사용하거나 공용 모듈로 빼서 중복을 만들지 않는다. 검증 실패 조건:
   - 필수 값 누락, 날짜 형식 오류, 파일 이름과 날짜 형식 불일치
   - 모르는 `tier`, `must` 항목이 하나도 없음
   - 출처가 없는 항목, `related.href`/`upcoming.href`가 내부 경로가 아님
   - 최신순 정렬 함수, 최신 회 조회 함수를 둔다.
3. **검사 스크립트** `apps/web/scripts/check-briefings.mts`와 `package.json`의 `check:briefings`(기존 `check:guides`와 같은 실행 방식).
4. **화면** — 모두 `SiteShell`과 기존 디자인 언어(가이드 화면 CSS 참고), 정적 생성, 공개 HTML에 본문 포함, 페이지별 `title`/`description` metadata.
   - `/briefing`: 최신 회 전체를 보여주고, 아래에 지난 회 목록(제목, 날짜, 한 줄 요약).
   - `/briefing/[week]`: 각 회. `generateStaticParams`로 생성하고 없는 날짜는 404.
   - 회 화면 구성: 제목·기준일 → 고지("YYYY-MM-DD 기준으로 정리한 소식입니다. 자세한 내용은 원문을 확인하세요.") → 🔴 이번 주 꼭 알아야 할 것 → 🟡 생활 소식 → ⚪ 호주 큰 뉴스(비어 있는 묶음은 숨김) → 📅 다가오는 일정 → 운영자 한마디.
   - 항목 카드: 제목, 요약, 원문 링크(출처 제목, 확인일, 새 탭·`rel="noopener noreferrer"`), 관련 화면 버튼(있을 때).
5. **메뉴와 홈**: `nav-menu.tsx`에 "주간 브리핑"(`/briefing`, `startsWith('/briefing')` 강조). 홈(`app/page.tsx`)의 적절한 위치에 최신 회 카드(제목, 한 줄 요약, "브리핑 보기")를 홈 디자인에 맞게 넣는다. 브리핑 파일이 하나도 없으면 카드를 숨긴다. 사이트맵이 있으면 브리핑 주소를 추가한다.
6. **GA4 이벤트**: `lib/analytics.ts`에 `BRIEFING_EVENTS`를 추가하고 클라이언트 컴포넌트에서 보낸다. 매개변수에 개인정보·입력값을 넣지 않는다.
   - `briefing_view` {week}: 회 화면이 보일 때 한 번
   - `briefing_source_click` {week, tier}
   - `briefing_related_click` {week, target: href}
   - `briefing_home_card_click` {week}
7. **문서**: `docs/개발/frontend/README.md`에 브리핑 화면과 검색 노출 요구사항을 적는다.
8. **예시 회**: 동작 확인용 `content/briefings/2026-11-30.md` 1개를 둔다(내용에 "예시"라고 분명히 쓴다). Step 1에서 실제 회로 바꾸면서 지운다.
9. 모바일(700px 이하)과 데스크톱에서 화면을 확인한다. 가로 스크롤이 없어야 한다.

## 완료 조건

- `pnpm --filter web check:briefings`, `pnpm --filter web check:guides`, `pnpm --filter web lint`, `pnpm --filter web build`가 종료 코드 0이다.
- 빌드 결과물의 `/briefing`과 `/briefing/2026-11-30` HTML에 항목 요약 문장과 원문 링크가 들어 있다.
- 출처가 빠진 항목, 외부 주소를 쓴 `related.href`를 일부러 넣으면 `check:briefings`가 실패한다. 확인 후 되돌린다.
