# Step 3 — guide-view-counts

## 읽을 자료

`docs/기획/proposals/PRD-tips-guides.md`의 G5, `docs/개발/adr/0015-guide-views-and-comments.md`, `apps/api/AGENTS.md`, `docs/개발/backend/API_AND_DATA_CONTRACT.md`, `packages/contracts/src/index.ts`, Step 0 결과(`apps/web/app/guides/`).

## 작업

1. Prisma 모델과 마이그레이션으로 `guide_view_daily`(글 slug, 한국 날짜, 방문자 키 해시; 세 값 고유)를 만든다.
2. API `guides` 모듈을 만든다.
   - `POST /api/v1/guides/{slug}/views`: `wohol_vid` 쿠키가 없으면 무작위 값으로 발급하고, 해시를 저장한다. 같은 날 중복은 무시한다. 로봇 User-Agent는 저장하지 않는다. 속도 제한을 건다.
   - `GET /api/v1/guides/views?slugs=a,b`: 글별 조회수.
   - slug 형식 검증, 응답 형식은 API 계약을 따른다.
3. `packages/contracts`에 경로와 응답 타입을 추가하고 `docs/개발/backend/API_AND_DATA_CONTRACT.md`를 갱신한다.
4. 웹: 상세는 그려진 뒤 조회를 보내고 숫자를 받아 제목 아래에 "조회 1,234"로 보여준다. 목록 카드에도 표시한다. API 실패 시 숫자만 숨긴다.
5. 개인정보처리방침에 방문자 쿠키(`wohol_vid`)의 목적·보관 기간을 추가한다.
6. 단위·통합 테스트: 같은 날 두 번 조회 → 1, 다음 날 → 2, 로봇 UA → 0, 잘못된 slug → 400.

## 완료 조건

- 루트 `pnpm lint`, `pnpm build`가 종료 코드 0이다.
- 테스트 PostgreSQL에 마이그레이션을 적용한 뒤 `pnpm --filter api test`가 종료 코드 0이다. 테스트 DB를 쓸 수 없으면 통과로 적지 않고 `[HARNESS_BLOCKED]`로 반환한다.
