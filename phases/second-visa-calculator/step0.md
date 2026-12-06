# Step 0 — calculator-rules-and-engine

## 읽을 자료

`docs/기획/proposals/PRD-second-visa-calculator.md`의 6.3, F1~F3, 6.5, 6.7, 6.8. `docs/sources/australia-whm-417.md`, `docs/sources/README.md`, `docs/sources/snapshots/specified-work-postcodes-2026-12-06.md`(우편번호 표 사본). `apps/web/AGENTS.md`. 실행 방식 참고: `apps/web/scripts/check-guides.mts`, `apps/web/lib/guides.ts`.

## 작업

1. 규칙 데이터 파일을 만든다(`apps/web/lib/second-visa/`).
   - 버전과 확인일이 붙은 규칙: 필요 일수(경로 ① 마감 2027-02-28 23:59 캔버라 시간, 세컨 88일·써드 179일 / 2027-03-01부터 세컨 120일·써드 179일), 주요 날짜, 업종 10개(PRD 6.3)와 각 업종이 대조할 지역 표.
   - 우편번호 표 세 개: 지방(Table 4), 북부(Table 3), 원격지(Table 1, Table 2). 공식 Specified work 페이지의 범위 표기를 그대로 옮기고 "a to b"는 양 끝을 포함한다. 주 전체가 인정되는 경우(SA, TAS, NT, Norfolk Island 등)는 주 단위 규칙으로 둔다. 산불·재난 지역 표는 넣지 않는다.
   - 출처 목록(ID, 제목, URL, 페이지 갱신일, 확인일, 한 줄 요약). 판정 규칙마다 출처 ID를 연결한다.
2. 계산 엔진을 화면과 분리한 순수 TypeScript 모듈로 만든다. 입력은 PRD 6.2의 항목, 출력은 다음과 같다.
   - 기간별: 인정 일수(달력 일수 환산), 판정(인정 / 확인 필요 / 불인정), 이유, 근거 출처 ID
   - 전체: 일한 날 합계, 인정 일수 합계, 경로 ①·② 각각의 목표, 남은 일수, 주 5일 가정 예상 날짜와 마감 전 여부, 전체 결과(계산상 충족 / 계산상 부족 / 확인 필요), 사용한 가정 목록
   - 규칙은 PRD F1~F3과 6.8을 따른다: 일한 날 × 7 ÷ 풀타임 주 근무일, 주별 상한 없음, 최소 총 기간 조건, 목표 ±1일 "확인 필요", 기간 겹침 "확인 필요", 일한 날 수가 달력 일수보다 많으면 입력 오류, ABN·현금은 "확인 필요", 업종 8~10번은 항상 "확인 필요", 120일 경로에서 총 기간 120일 미만은 "확인 필요", 2027-03-01 이후 경로 ①은 "마감됨".
   - "오늘"은 인수로 받는다(테스트에서 날짜를 고정하기 위해).
3. 테스트 코드를 쓴다. 새 의존성을 추가하지 않고 Node 내장 테스트 실행기(`node --test`)로 돌린다. `apps/web/package.json`에 `test:calculator` 스크립트를 추가한다.
   - 공식 예시: Karsten(88일 풀타임 → 충족), Kim(주 2일 3개월 → 부족), Karla(120일 풀타임 + 2주에 5일 122일 → 61일, 합계 179일 이상), Petra(88일 계약 중 무급 5일 + 다른 곳 5일 → 충족), Jian·Sophia(주 5~6일 3개월 → 충족), 2주 근무·2주 휴무 교대(28일)
   - 경계값: 87·88·89일, 119·120·121일, 총 기간이 기준보다 짧은 경우
   - 우편번호: 범위 양 끝, 범위 밖, 주 전체 인정, 업종과 표가 맞지 않는 경우(예: 호텔 일인데 지방 표에만 있는 우편번호)
   - 예상 날짜: 2월 28일 전/후, 비자 만료일 전/후, 2027-03-01 이후 경로 ① 마감
4. `docs/sources/australia-whm-417.md`의 반영 위치에 규칙 데이터 파일 경로를 추가한다.

## 완료 조건

- `pnpm --filter web test:calculator`, `pnpm --filter web lint`, `pnpm --filter web build`가 종료 코드 0이다.
- 우편번호 데이터는 `docs/sources/snapshots/specified-work-postcodes-2026-12-06.md`(공식 페이지 Table 1~4를 2026-12-06 브라우저로 옮긴 사본, 페이지 갱신일 2026-11-04)에서 그대로 옮긴다. 공식 사이트는 자동 접속을 HTTP 403으로 막으므로 다시 받아오지 않는다. 사본에 없는 값은 추측으로 채우지 않는다.
