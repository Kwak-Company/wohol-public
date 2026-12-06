# 프론트엔드 작업 지침

- Next.js App Router와 TypeScript를 사용한다. 선택 이유는 `docs/개발/adr/0001-frontend-framework.md`에 있다.
- 화면 요구사항은 `docs/기획/PRD.md`, 화면 설계는 `docs/개발/frontend/`에서 확인한다.
- 공개 정보 페이지는 HTML에 핵심 내용이 포함되도록 렌더링하고, 페이지별 제목·설명과 검색 노출 설정을 확인한다.
- 백엔드와 주고받는 데이터는 명시적인 API 계약으로 관리한다. 브라우저에 비밀키를 노출하지 않는다.

## 화면·입력 UI 규칙

- 모든 화면은 홈과 같은 디자인 언어를 따른다. 새 페이지는 `app/site-shell.tsx`의 `SiteShell`로 감싸고, 파란 헤더·둥근 카드·Pretendard 글꼴을 쓴다. 스타일이 없는 기본 HTML 모양의 화면을 배포하지 않는다.
- 브라우저·OS가 그리는 팝업(`<select>` 드롭다운, `<input type="date">` 달력, 시간·색상 선택 등)은 CSS로 꾸밀 수 없으므로 화면에 직접 쓰지 않는다. `app/ui/`의 `Select`, `DatePicker`를 사용하고, 필요한 다른 입력 유형이 생기면 같은 폴더에 같은 방식의 컴포넌트를 만든다.
- 입력 컴포넌트는 둥근 모양(입력창 14px, 팝업 18px, 항목 12px, 버튼·칩은 pill)과 홈의 파란색 계열 색상을 쓴다. 색상·면·그림자 값은 `docs/개발/frontend/DESIGN.md`를 따른다.
- 커스텀 입력은 키보드(방향키·Enter·Space·Esc·Tab)와 스크린리더(`role`, `aria-*`)로 조작할 수 있어야 한다. 폼 제출용 값은 `name`이 붙은 hidden input으로 넘기며, hidden input은 브라우저 필수 검증이 되지 않으므로 제출 함수에서 직접 검증한다.
- 체크박스도 기본 모양을 그대로 쓰지 않고 `appearance: none`으로 둥글게 꾸민다(`.field-check`).
- 새 화면은 데스크톱(넓은 2단 등)과 모바일(700px 이하, 1단) 모두에서 확인한다. 팝업이 카드 밖으로 잘리거나 가로 스크롤이 생기면 안 된다.
