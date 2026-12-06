# Step 5 — guide-community-topics

## 읽을 자료

`docs/기획/proposals/PRD-tips-guides.md`의 G3·G7, `docs/sources/README.md`의 단톡 경험담 규칙, `docs/개발/adr/0013-guide-content-in-repo.md`의 본문 상자.

## 작업

1. 카카오 오픈채팅 TXT 2개 방을 주제별로 다시 분석해 질문한 사람 수와 답변 경험담을 모은다. 원문과 닉네임은 저장소에 두지 않는다.
2. 로더에 `community`, `order`, 출처 `note`, 카테고리 `money`·`life`, 본문 상자(`:::community`, `:::myth`, `:::note`)를 더한다.
3. 첫 일자리, 출국·첫 주, 시급·트라이얼, 세금·TFN·슈퍼, 영어, 보험·병원, 운전면허 가이드 7개를 쓴다.
   - 공식 내용은 공식 출처로 확인한 것만 쓰고, 경험담은 `:::community`, 오해 바로잡기는 `:::myth` 상자에 둔다.
   - 자주 바뀌는 수치(최저임금, 세율, 면허 규칙)는 적용 시점이나 확인일을 본문에 적는다.
4. 주제별 출처 대장을 `docs/sources/`에 둔다.

## 완료 조건

- `pnpm --filter web check:guides`, `pnpm --filter web build`가 종료 코드 0이다.
- 경험담 상자를 쓰면서 `community`가 없거나 상자가 닫히지 않은 파일을 넣으면 `check:guides`가 실패한다.

## 기록

- Step 2의 쉐어 체크리스트는 이 step에서 `sharehouse.md`(계획서의 `sharehouse-checklist.md` 대신)로 함께 썼다.
- 일부 공식 사이트(fairwork.gov.au, ato.gov.au, servicesaustralia.gov.au)가 자동 접속을 막아 공식 도메인 검색 결과로 문구를 확인했다. 각 근거의 `note`와 출처 대장에 적었다.
