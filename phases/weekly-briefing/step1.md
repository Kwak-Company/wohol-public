# Step 1 — first-briefing-issue

## 읽을 자료

Step 0 결과, `docs/기획/proposals/PRD-weekly-briefing.md`의 B1~B5, `docs/sources/README.md`, `docs/sources/australia-whm-417.md`, `apps/web/content/guides/`의 기존 가이드 목록(관련 링크 대상).

## 작업

1. 첫 회 `apps/web/content/briefings/2026-12-07.md`를 쓴다. 제목은 "12월 첫째 주 워홀 브리핑". 운영자가 고른 아래 항목을 싣는다. **모든 날짜·금액·수치는 공식 원문을 직접 열어 대조한다.** 공식 원문으로 확인되지 않은 수치는 빼거나 확인된 범위로 고쳐 쓴다.

   🔴 `must`
   - 세컨·써드 워홀 사전 등록 시작(2026-12-01), 등록비, 첫 초청 시기, 2027-02-28까지 바로 신청 가능 → 내무부 WHM 페이지. related: `/second-visa-calculator`
   - 2026-27 인원 상한(세컨·써드) → 내무부. related: 세컨·써드 가이드(`/guides/second-third-whm-changes`)
   - 2027-03-01부터 세컨 지정 근무일 120일(써드 179일 유지) → 내무부. related: `/second-visa-calculator`
   - 2026-11-28부터 호주 안에서 신청하는 일부 비자에 $1,500 추가 요금 → 내무부 또는 법령(Federal Register of Legislation, F2026L01607로 알려짐). **대상 비자 목록은 공식 원문 기준으로만 쓴다.**
   - 2026-11-03 RBA 기준금리 4.85%로 인상, 다음 결정 2026-12-08 → RBA 보도자료
   - 최근 물가상승률 → ABS 최신 CPI 발표(수치와 기준 기간을 원문대로)

   🟡 `life`
   - 기름값: 최근 수준 → ACCC 주간 유가 모니터링 등 공식·준공식 자료. 12월 기준 수치를 확인하지 못하면 "최근 리터당 $2 안팎" 같은 표현 대신 확인된 날짜의 수치만 쓴다.
   - 여름 폭염 경보 → 기상청(BoM) 경보 페이지. 야외·농장 작업 안전 한 줄. related: 일 관련 가이드가 있으면 연결
   - 시드니 집값 하락 → 공신력 있는 지수 발표(CoreLogic/Cotality 등) 원문으로 수치 확인. 확인 못 하면 뺀다.
   - 만 16세 미만 SNS 이용 제한 시행 1년(2026-12-10) → eSafety

   ⚪ `big`
   - 2026-11-28 빅토리아 주 선거: 자유·국민 연합 승리, 노동당 12년 집권 종료, 새 주총리 → 빅토리아 선거관리위원회(VEC) 또는 공신력 있는 언론. 최종 의석은 확정된 것만 쓴다.

   📅 `upcoming`: 2026-12-08 RBA 금리 발표, 2027-01 중순 첫 초청(공식 표현대로), 2027-02-28 바로 신청 마감, 2027-03-01 세컨 120일 적용.

2. 요약은 쉬운 한국어로 1~3문장, 기사 본문을 옮기지 않는다. 정치 항목은 사실만 쓰고 평가하지 않는다.
3. 원문 사이트가 자동 접속을 막아 검색 결과로 확인했다면 `note`에 그렇게 적는다(`docs/sources/README.md`).
4. Step 0의 예시 회(`2026-11-30.md`)를 지운다.
5. 출처 대장 `docs/sources/australia-news-briefing.md`를 만든다. 형식은 `docs/sources/README.md`를 따르고, 회차별로 출처·페이지 갱신일·확인일·반영 내용·반영 위치(브리핑 파일 경로)를 적는다. 비자 항목은 `docs/sources/australia-whm-417.md`의 확인일과 반영 위치도 갱신한다.

## 완료 조건

- `pnpm --filter web check:briefings`, `pnpm --filter web lint`, `pnpm --filter web build`가 종료 코드 0이다.
- 결과 보고에 항목별로 대조한 공식 원문 URL과 확인한 수치를 적는다. 뺀 항목과 이유도 적는다.
- 🔴 항목의 공식 원문을 하나도 열 수 없으면 추측으로 쓰지 않는다. `[HARNESS_BLOCKED]`와 열리지 않은 URL을 반환한다.
