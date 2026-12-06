# Step 1 — guide-second-visa-changes

## 읽을 자료

Step 0 결과, `docs/기획/proposals/PRD-second-visa-calculator.md`의 F6과 6.4, `docs/sources/australia-whm-417.md`.

## 작업

1. 이민성 공식 페이지 4개를 다시 열어 내용과 "Last updated"를 확인한다. URL은 `docs/sources/australia-whm-417.md`에 있다.
   - 이 환경은 `immi.homeaffairs.gov.au`를 허용한다.
   - 바뀐 내용이 있으면 출처 대장과 계산기 PRD를 먼저 고친다.
2. `apps/web/content/guides/second-third-whm-changes.md`를 쓴다. 쉬운 한국어로, 아래 내용을 담는다.
   - 무엇이 바뀌었나
     - 2027-02-28 23:59 AEDT까지 바로 신청: 세컨 88일, 써드 179일
     - 2027-03-01부터 등록 → 추첨 → 초청 → 신청: 세컨 120일
   - 등록 기간, 등록비, 정원, 추첨 일정(확정일과 미정 구분), 초청 유효 기간
   - 일수는 이전 비자 기간에 채워야 한다는 점, 3월 이전 근무도 인정된다는 점
   - 자주 묻는 질문
     - 확정인가요?
     - 이미 채운 88일은 어떻게 되나요?
     - 일수를 다 채우기 전에 등록해도 되나요?
     - 등록하면 비자가 연장되나요?
     - 추첨에서 떨어지면 어떻게 되나요?
   - 승인 현황(`/`) 링크
   - 계산기는 아직 없으므로 링크하지 않는다.
3. 모든 날짜와 수치는 공식 원문과 대조한다. 공식 문구로 확인되지 않은 내용은 쓰지 않는다.
4. Step 0의 예시 가이드를 지운다.
5. `docs/sources/australia-whm-417.md`의 확인일과 반영 위치에 이 가이드 경로를 추가한다.

## 완료 조건

- `pnpm --filter web check:guides`, `pnpm --filter web build`가 종료 코드 0이다.
- 가이드의 모든 수치와 날짜가 공식 원문과 일치한다. 대조한 목록을 결과 보고에 적는다.
- 공식 페이지를 열 수 없으면 추측으로 쓰지 않는다. `[HARNESS_BLOCKED]`와 열리지 않은 URL을 반환한다.
