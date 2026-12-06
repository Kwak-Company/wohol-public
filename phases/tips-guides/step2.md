# Step 2 — guide-sharehouse-checklist

## 읽을 자료

Step 0 결과, `docs/기획/proposals/PRD-tips-guides.md`의 G3, `docs/sources/README.md`.

## 작업

1. 주요 주의 공식 임대 기관 안내를 찾아 읽는다.
   - 대상 주: NSW, VIC, QLD, WA. 우선 확인할 기관:
     - NSW Fair Trading
     - Consumer Affairs Victoria
     - Residential Tenancies Authority(QLD)
     - WA Consumer Protection
   - 확인할 항목:
     - 쉐어·하숙(룸 렌트) 형태에 임대차법이 적용되는지
     - 본드 공식 등록 의무와 등록 기관
     - 서면 계약
     - 노티스 기간
     - 본드 분쟁 신청 경로
2. 공식 페이지를 근거로 `apps/web/content/guides/sharehouse-checklist.md`를 쓴다.
   - 계약 전 체크리스트: 인스펙션, 서면 계약, 본드 공식 등록 여부, 현금 거래와 영수증, 노티스 기간, 빌 분담 기준
   - 주별 차이표
   - 본드 문제가 생겼을 때 할 일
3. 공식 문구로 확인되지 않은 내용(단톡 경험담, 일반 상식)은 근거로 쓰지 않는다. 집주인 평판이나 개인 실명은 다루지 않는다.
4. `docs/sources/australia-sharehouse.md`에 출처, 페이지 갱신일, 확인일, 반영 내용, 반영 위치를 기록한다.

## 완료 조건

- `pnpm --filter web check:guides`, `pnpm --filter web build`가 종료 코드 0이다.
- 체크리스트의 모든 규칙 문장이 출처 대장에 기록된 공식 페이지와 대응한다.
- 공식 사이트가 네트워크 정책으로 막혀 있으면 내용을 추측으로 채우지 않는다. `[HARNESS_BLOCKED]`와 막힌 호스트 목록을 반환한다. 사용자가 환경 허용 목록에 추가한 뒤 다시 실행한다.
