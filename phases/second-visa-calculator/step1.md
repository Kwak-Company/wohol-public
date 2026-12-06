# Step 1 — calculator-page

## 읽을 자료

`docs/기획/proposals/PRD-second-visa-calculator.md`의 6.1, 6.2, F4~F8. `apps/web/AGENTS.md`, `docs/개발/frontend/`, `docs/개발/adr/0010-ga4-web-analytics.md`. Step 0 결과(`apps/web/lib/second-visa/`). 기존 화면: `apps/web/app/site-shell.tsx`, `apps/web/app/page.tsx`, `apps/web/app/ui/`, `apps/web/content/guides/second-third-whm-changes.md`.

## 작업

1. `/second-visa-calculator` 페이지를 만든다. `SiteShell`로 감싸고 홈과 같은 디자인 언어를 쓴다.
   - 제목 "세컨 비자 근무일 계산기", 아래에 "써드 비자 일수도 계산할 수 있어요"
   - 페이지 제목·설명에 "세컨 120일", "2월 28일 마감" 같은 검색어를 넣는다. 공개 안내 문구(F6 요약, 근거 영역)는 HTML에 렌더링한다.
2. F6 제도 변경 요약: 핵심 3줄, 주요 날짜, "자세한 제도 안내 보기" 링크. 각 항목에 근거 링크와 확인일. 날짜와 문구는 Step 0의 규칙 데이터에서 가져온다.
3. 입력 화면(PRD 6.2): 목표 차수, 비자 만료일, 근무 기간 카드 추가·삭제(우편번호, 업종, 시작일·종료일, 일한 날 입력 방식 두 가지, 풀타임 주 근무일 기본 5, 급여 방식). 선택·날짜 입력은 `app/ui/`의 `Select`, `DatePicker`를 쓴다. "첫 워홀 비자 기간에 일한 것만 넣어주세요" 안내.
4. 결과 화면: Step 0 엔진의 출력을 그대로 보여준다. 전체 결과와 기간별 판정은 F7 문구를 쓴다. 가정 목록, 두 경로 판정과 예상 날짜, 판정별 근거 링크, 증빙 체크리스트, "참고용이에요. 승인을 보장하지 않아요" 고지. 다음 행동 링크(가이드 글, 승인 현황, 내 사례 등록, 비로그인 시 카카오 로그인 권유).
5. F4 근거 영역: 하단에 출처 목록(제목, 링크, 페이지 갱신일, 확인일, 요약). 확인일이 30일을 넘으면 "최근 확인 전" 표시.
6. 입력 저장(비로그인): localStorage에 저장하고 다시 들어오면 복원한다. "지우고 새로 하기" 버튼. 서버로 보내지 않는다. 저장 형식에 버전 번호를 넣는다(Step 3에서 서버 저장과 같은 형식을 쓴다).
7. 진입 경로: `SiteShell` 상단 메뉴에 "세컨 비자 근무일 계산기" 추가, 첫 화면에 계산기 배너, 가이드 글 `second-third-whm-changes.md`에 "내 일수 계산해보기" 링크 추가(가이드 검사 규칙을 지킨다).
8. F8 GA4 이벤트 4개(진입, 입력 시작, 결과 보기, 다음 행동 클릭 종류). 입력값은 보내지 않는다.
9. 데스크톱과 모바일(700px 이하)에서 확인한다. 팝업이 카드 밖으로 잘리거나 가로 스크롤이 생기면 안 된다.

## 완료 조건

- `pnpm --filter web test:calculator`, `pnpm --filter web lint`, `pnpm --filter web build`가 종료 코드 0이다.
- 가이드 글을 고쳤으면 `pnpm --filter web check:guides`도 종료 코드 0이다.
