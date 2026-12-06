# 호주 Working Holiday (subclass 417) 세컨·써드 규칙 출처

## 공식 출처

| 출처 | 페이지 갱신일 | 확인일 | 반영한 내용 | 반영 위치 |
| --- | --- | --- | --- | --- |
| [Specified work for Working Holiday visa (subclass 417)](https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-417/specified-work) | 2026-11-04 | 2026-12-06 | 인정 업종·지역 정의, 업종 지원 업무 한시 인정, 지역별 우편번호 표, 일수 세는 법(풀타임 직원의 근무일 수 기준, 최소 총 기간, 파트타임 비율, 주마다 다른 근무일, 표준 하루 근무 시간, 하루 1일 상한, 유급 공휴일·병가, 무급 날씨 휴무 제외, 교대 근무), 일한 시점 규칙(이전 비자 기간, 브릿징 예외), 급여·자원봉사 규칙 | `docs/기획/proposals/PRD-second-visa-calculator.md` 6.7, `docs/sources/snapshots/specified-work-postcodes-2026-12-06.md`(Table 1~4 사본. 자동 접속이 HTTP 403이라 브라우저로 열어 옮김), `apps/web/lib/second-visa/rules.ts`(출처 ID `specified-work`, 업종·일수 규칙), `apps/web/lib/second-visa/postcodes.ts`(Table 1~4 우편번호) |
| [Second Working Holiday visa (subclass 417)](https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-417/second-working-holiday-417) | 2026-11-05 | 2026-12-03 | 세컨 증빙 목록(페이슬립, 은행 내역, 피스레이트 계약서, 세금 신고서, 고용주 레퍼런스 등), 이민성의 고용주 확인 가능성 | PRD 6.7, `apps/web/lib/second-visa/rules.ts`(출처 ID `second-417`, 급여 방식 판정, 증빙 체크리스트 `EVIDENCE_CHECKLIST`) |
| [Third Working Holiday visa (subclass 417)](https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-417/third-working-holiday-417) | 2026-11-05 | 2026-12-03 | 써드 증빙 목록(세컨과 같음) | PRD 6.7, `apps/web/lib/second-visa/rules.ts`(출처 ID `third-417`) |
| [New registration and invitation process for second and third WHMs](https://immi.homeaffairs.gov.au/what-we-do/whm-program/latest-news/new-registration-and-invitation-process-for-second-and-third-whms) | 2026-11-27 | 2026-12-05 | 2026-11-28 시행, 2026-12-01 등록 시작. 2027-02-28 23:59 AEDT까지 바로 신청(세컨 88일·써드 179일). 2027-03-01부터 등록·선발·초청 후 신청, 세컨 120일. 정원(세컨 45,000·써드 25,000), 등록비 AUD 25, 등록 마감 2027-06-30, 선발일(2027-01-18, 02-15, 3~6월 미정), 초청 유효 12개월. 2026-12-05 재확인: 위 내용 변경 없음, 등록 양식 4종·카테고리별 1회 등록(중복 시 전부 무효)·등록비 환불 불가·탈락 시 같은 연도 다음 회차 자동 포함·등록이 비자 연장·브릿징 자격을 주지 않음·생년월일과 VGN 일치 요건 추가 반영 | PRD 2, 6.4(F3·F6), 6.7, `apps/web/content/guides/second-third-whm-changes.md`, `apps/web/lib/second-visa/rules.ts`(출처 ID `registration-process`, 필요 일수·경로 ① 마감·주요 날짜·제도 변경 요약 `POLICY_SUMMARY`), 계산기 화면 `apps/web/app/second-visa-calculator/`(F6 요약, 근거 영역), `apps/web/content/briefings/2026-12-07.md`(주간 브리핑 🔴 1~3번) |

## 다시 확인할 것

- 2027년 3~6월 선발 일정이 공지에 추가되는지 확인한다.
- 120일 기준일 때 "최소 총 기간" 문구가 바뀌는지 확인한다.
- 산불·재난 지역 우편번호 표가 바뀌는지 확인한다(자주 바뀜).
- 주 전체 인정 행(SA, TAS, NT)은 공식 표에 주별 우편번호 범위가 없어 우편번호 첫 자리 관례(SA 5, TAS 7, NT 08·09)로 주를 판단한다(공식 출처 미확인, `apps/web/lib/second-visa/postcodes.ts`의 `STATE_BY_PREFIX_ASSUMPTION`). 노퍽섬 우편번호는 사본에 없어 넣지 않았고, 지방 표 불인정 판정에 노퍽섬 안내를 붙인다.

## 사용자 근거

| 근거 | 분석일 | 내용 | 반영 위치 |
| --- | --- | --- | --- |
| 운영자가 내보낸 카카오 오픈채팅 TXT 2개 방(2026-09-14 ~ 12-03, 사람이 쓴 메시지 8,547개) | 2026-12-03 | 세컨 일수·증빙·지역·업종·신청 시기 직접 질문 약 50건, 추첨제 관련 메시지 약 100건. 원문과 닉네임은 저장소에 두지 않는다 | PRD 2 |
| 같은 TXT 2개 방, 꿀팁 가이드용 주제별 재분석 | 2026-12-05 | 주제별 질문한 사람 수(세컨·써드 139, 첫 일자리 97, 출국·첫 주 95, 쉐어 76, 시급 61, 영어 52, 세금 44, 보험 35, 운전 24)와 답변 경험담 요약. 원문·닉네임 없음 | `apps/web/content/guides/*.md`의 단톡 경험담 상자 |
