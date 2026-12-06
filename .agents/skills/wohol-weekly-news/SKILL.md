---
name: wohol-weekly-news
description: Use when writing and publishing the next weekly "호주 뉴스" issue (주간 브리핑, 이번 주 뉴스 작성, 다음 회 만들기) for wohol.co.kr, including the scheduled cloud run that verifies, merges and deploys it every Sunday.
---

# 호주 뉴스(주간 브리핑) 다음 회 만들고 게시하기

다음 회 파일 하나와 출처 기록을 만들고, 스스로 재검토한 뒤 모든 게시 조건(8절)을 통과하면 PR을 main에 머지해 게시한다(2026-12-06 운영자 결정, PRD-weekly-briefing §6, ADR-017). 사람이 확인하지 않고 공개되므로, 확실하지 않은 소식은 싣지 않는 쪽을 고른다. 조건 하나라도 못 넘으면 머지하지 않고 PR로 남긴다.

먼저 읽는다: `docs/기획/proposals/PRD-weekly-briefing.md`(B1~B5), `docs/sources/README.md`, `docs/sources/australia-news-briefing.md`, `apps/web/content/briefings/`의 가장 최근 파일, `apps/web/lib/briefings.ts`(파일 형식 검증).

## 1. 회차 정하기

- 회차 날짜는 **다음 월요일**(Asia/Seoul 기준, 오늘이 월요일이면 오늘)이다. 파일은 `apps/web/content/briefings/<YYYY-MM-DD>.md`, `publishedOn`도 그 날짜다.
- 그 파일이 이미 있거나, 같은 날짜의 열린 PR(`news/<YYYY-MM-DD>` 브랜치)이 있으면 아무것도 만들지 않고 그 사실만 보고하고 끝낸다.
- 작업 브랜치는 origin/main에서 만든 `news/<YYYY-MM-DD>`이다.
- 수집 기간은 직전 회 `publishedOn` 다음 날부터 오늘까지다.

## 2. 소식 찾기

직전 회 파일과 출처 대장을 읽고 이미 실은 소식은 다시 항목으로 쓰지 않는다(날짜가 남은 일은 `upcoming`에 한 줄로 둔다). 아래 출처부터 WebSearch·WebFetch로 확인한다.

독자는 호주에 있거나 갈 예정인 한국인(워홀러 중심, 유학생·이민 준비자 포함)이다. 워홀 소식만이 아니라 이 독자에게 중요한 호주 이슈와 한국인 관련 소식을 함께 싣는다.

| 등급(파일 `tier`) | 무엇                                                                                                                                                                                     | 개수 | 먼저 볼 출처                                                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `must`            | 비자·이민 정책 전반(워홀 417·462, 학생·취업·영주·파트너 비자, 이민 정원, 비자 요금), 기준금리, 물가, 최저임금·세금·연금(super), 한국↔호주 협정·제도(워홀 협정, 운전면허, 무비자·ETA 등) | 1~6  | immi.homeaffairs.gov.au(latest news), legislation.gov.au, rba.gov.au, abs.gov.au, fairwork.gov.au, ato.gov.au, 외교부·주호주 대사관·주시드니 총영사관 공지 |
| `life`            | 기름값, 날씨·재난·안전 경보, 집값·렌트, 생활에 닿는 새 제도, 한국인 대상 안전 공지(영사관 사건·사기 주의 등), 한국↔호주 항공·환율처럼 한국인 생활에 닿는 소식                           | 0~4  | aip.com.au, bom.gov.au, cotality.com/au, 주 정부 사이트, esafety.gov.au, 주시드니 총영사관·외교부 해외안전여행, 한국은행                                   |
| `big`             | 선거·큰 사회 사건, 한국인·한인 사회가 관련된 큰 사건, 한-호 정상회담·외교 소식                                                                                                           | 0~2  | abc.net.au/news, sbs.com.au(한국어 포함), 선거관리위원회, 외교부 보도자료                                                                                  |

- 정치 소식은 정책이 독자(호주의 한국인)에게 영향을 줄 때만 싣는다.
- 한국인 관련 사건·사고는 공식 발표(경찰·영사관·외교부)나 주요 언론으로 확인된 것만 싣고, 피해자·관련자 이름 같은 개인 정보는 쓰지 않는다. 혐오를 부추기는 표현을 쓰지 않는다.
- 연예·스포츠·가십은 싣지 않는다.
- 그 주에 `life`·`big` 소식이 없으면 비워 둔다. 개수를 채우려고 약한 소식을 넣지 않는다.

## 3. 사실 확인(B5)

- `must` 항목은 **공식 원문**(정부·법령·RBA·ABS·외교부·영사관 등)을 직접 열어 숫자·날짜·대상을 확인한 뒤에만 싣는다. 언론 기사만으로는 싣지 않는다.
- `life`·`big`은 공식 원문이 없으면 ABC·SBS 같은 주요 언론 원문으로 확인한다.
- 출처끼리 다르면 공식 원문을 따른다. 확인하지 못한 소식은 싣지 않고 PR 본문 "싣지 않은 소식"에 이유와 함께 적는다.
- 자동 접속이 막힌 페이지(HTTP 403 등)는 우회하지 않는다. 다른 공식 원문으로 확인되면 그것을 쓰고, 안 되면 싣지 않은 채 PR 본문 "직접 확인 필요"에 URL을 적는다.
- 기사 문장·사진을 옮기지 않는다. 요약은 내 말로 쓴다.

## 3-1. 이번 주에 올릴지 정하기

3절 확인을 통과한 `must` 소식이 하나도 없으면 **이번 주는 건너뛴다.** 파일·브랜치·PR을 만들지 않고 "이번 주 올릴 소식 없음"과 검토한 후보·뺀 이유만 보고하고 끝낸다. `life`·`big`만으로는 회차를 만들지 않는다(파일 검증도 `must` 1개 이상을 요구한다). 건너뛴 주에는 사이트가 직전 회를 그대로 보여준다.

## 4. 파일 쓰기

직전 회 파일과 같은 frontmatter 구조를 쓴다: `title`, `publishedOn`, `summary`, `items[]`(`tier`, `title`, `summary`, `sources[]`의 `title`·`url`·`pageUpdatedOn`(있으면)·`checkedOn`·`note`(선택), `related`(선택: `href`, `label`)), `upcoming[]`(`date`, `label`, `href` 선택).

- `title`: `<월> <N>째 주 호주 뉴스` (예: `12월 둘째 주 호주 뉴스`).
- `summary`: 이번 회 핵심을 쉼표로 이은 한 줄.
- 항목 순서는 `must` → `life` → `big`. 항목 `title`은 한 줄로 끝나는 길이, `summary`는 1~3문장 해요체.
- 날짜는 `YYYY-MM-DD`, 돈은 AUD, 시각에는 시간대(AEDT 등)를 붙인다. `checkedOn`은 실제로 연 날이다.
- `related.href`는 사이트 안 경로만 쓴다(예: `/second-visa-calculator`, `/guides/<slug>`, `/`). 있는 경로인지 `apps/web/app/`과 `apps/web/content/guides/`에서 확인한다.
- `upcoming`: 지난 날짜는 빼고, 새로 알게 된 날짜를 넣는다. 날짜순.
- 본문(운영자 한마디)은 비워 둔다(비면 화면에서 숨는다). 운영자가 나중에 쓴다.

## 5. 출처 기록

`docs/sources/australia-news-briefing.md`에 `## <YYYY-MM-DD> (`apps/web/content/briefings/<YYYY-MM-DD>.md`)` 절을 직전 회와 같은 표 형식으로 맨 위 회차 절 앞에 추가한다(출처, 페이지 갱신일, 확인일, 반영한 내용, 반영 위치). 싣지 않은 소식도 그 절 아래에 이유와 함께 적는다. 비자 규칙이 바뀐 소식이면 `docs/sources/australia-whm-417.md`에도 한 줄 남긴다.

## 6. 검증

```bash
pnpm install --frozen-lockfile
pnpm --filter web check:briefings
npx prettier --check --end-of-line auto <바꾼 파일들>
pnpm build
```

실패하면 고쳐서 다시 돌린다. 세 번 고쳐도 안 되면 실패한 명령과 출력을 PR 본문에 적고 PR 제목 앞에 `[확인 필요]`를 붙인다.

## 7. 재검토

파일을 다 쓴 뒤, 쓴 내용을 믿지 말고 처음 보는 사람처럼 다시 확인한다.

- 항목마다 `sources[].url`을 **다시 열어** 제목·요약의 숫자, 날짜, 금액, 비율, 대상(어떤 비자·어느 주), 시행일이 원문과 글자 그대로 맞는지 대조한다.
- 비자 소식은 417·462(워홀)에 해당하는지 원문의 비자 목록으로 확인한다. 해당하지 않으면 요약에 "워홀은 해당 없음"을 적는다.
- 금리·물가는 발표 기관(RBA·ABS)의 해당 회차 발표문 숫자만 쓴다. 예상치·언론 전망은 싣지 않는다.
- 이미 지난 일을 "예정"으로, 예정을 "확정"으로 쓰지 않았는지 오늘 날짜 기준으로 본다.
- 하나라도 안 맞으면 고치거나 그 항목을 뺀다. 뺀 항목은 PR 본문 "싣지 않은 소식"에 적는다.

## 8. 커밋, PR, 게시

- 커밋: `[FE] feat: <YYYY-MM-DD> 호주 뉴스 추가` (`docs/개발/COMMIT_CONVENTION.md`).
- `news/<YYYY-MM-DD>` 브랜치를 푸시하고 main 대상 PR을 연다. 제목: `<title>`.
- PR 본문:
  - 실은 소식 목록(등급, 제목, 확인한 원문 URL, 재검토 결과)
  - 싣지 않은 소식과 이유
  - 직접 확인 필요(막힌 URL)
  - 실행한 검증 명령과 결과

**게시 조건.** 아래를 모두 만족할 때만 머지한다.

1. 6절 검증 명령이 모두 종료 코드 0이다.
2. 7절 재검토에서 남은 불일치가 없다.
3. 모든 `must` 항목에 공식 원문 출처가 있다.
4. 바꾼 파일이 `apps/web/content/briefings/<YYYY-MM-DD>.md`, `docs/sources/australia-news-briefing.md`, (필요하면) `docs/sources/australia-whm-417.md`뿐이다. 코드·설정·다른 콘텐츠는 바꾸지 않는다.
5. PR 브랜치가 최신 origin/main 위에 있고 충돌이 없다.

**머지.** 조건을 모두 넘으면 `gh pr merge <번호> --squash --delete-branch`로 머지한다. `gh`를 쓸 수 없으면 최신 origin/main 위로 리베이스한 브랜치를 `git push origin HEAD:main`(fast-forward만, `--force` 금지)으로 올린다. main에 들어가면 Deploy 워크플로가 자동 배포한다.

**머지하지 않을 때.** 조건을 하나라도 못 넘거나 머지가 실패하면 머지하지 않는다. PR 제목 앞에 `[확인 필요]`를 붙이고, 어느 조건에서 멈췄는지 PR 본문 맨 위에 적는다.

- main을 강제로 푸시하거나 다른 브랜치·PR을 건드리지 않는다.
