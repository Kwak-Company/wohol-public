# 링크 모음(/links)과 워홀 용어 사전 출처

> 2026-12-05 확인. 이 개발 환경에서 대부분의 외부 사이트 접속이 막혀 있어, 공식 사이트는 공식 도메인으로 제한한 검색 결과로 주소와 내용을 확인했다. 민간·커뮤니티 사이트는 검색 결과로 이름과 주소만 확인했고, 실제 접속은 확인하지 못했다.

## 링크 모음

링크 데이터는 `apps/web/lib/links.ts`에 있고, 링크마다 확인일(`checkedOn`)을 둔다. `pnpm --filter web check:guides`가 https 주소, 중복, 확인일 형식을 검사한다.

2026-12-05 운영자 결정으로 검색으로 바로 찾기 어려운 구인·쉐어·한인 커뮤니티 사이트만 남겼다(31개 → 9개). 같은 날 운영자가 준 오픈채팅방 입장 링크 4개를 더했다(13개). 호주앤아이는 2025년 말 시작한 신생 사이트라 넣지 않았다. 정부 공식 안내는 각 가이드 출처에 있다.

| 링크 | 확인 방법 | 비고 |
| --- | --- | --- |
| SEEK, Indeed, Gumtree, Flatmates | 널리 쓰이는 첫 화면 주소 | 민간 |
| 호주나라, 호주바다, 썬브리즈번 | 블로그 글에 소개된 도메인 | 운영 여부 미확인 |
| 퍼참(cafe.daum.net/aushome) | 다음 카페 검색 결과, 2026년 게시물 확인 | 가입 기간 제한 공지 있음 |
| 케언즈로 가는 길(다음 카페) | 다음 카페 검색 결과, 2026년 게시물 확인 | |
| 오픈채팅방 4개(open.kakao.com) | 운영자가 직접 준 입장 링크와 방 이름 | 링크 만료 여부는 운영자가 확인 |

운영자가 받은 공유 자료("호주 기본 자료 2025", 2025-02-19 작성)의 지역 커뮤니티 목록을 출발점으로 삼았다. 애들레이드·퀸즐랜드 일부 카페와 멜번스카이는 검색으로 확인되지 않아 넣지 않았다.

## 워홀 용어 사전 (`apps/web/content/guides/whv-glossary.md`)

공유 자료를 옮기지 않고 새로 썼다. 규칙이 걸린 용어만 공식 출처로 확인했다.

| 용어 | 출처 | 반영 내용 |
| --- | --- | --- |
| 무급 봉사와 세컨 일수 | [Specified work (Home Affairs)](https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-417/specified-work) | 급여를 받은 일만 인정, 무급 봉사는 산불·재난 복구 지역만 |
| 캐주얼 로딩 25%, 어워드 | [Minimum wages (FWO)](https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/minimum-wages) | |
| ABN Lookup | [ABN Lookup](https://abr.business.gov.au/) | 무료, 로그인 없이 Active/Cancelled 확인 |
| 화이트카드 | [SafeWork NSW](https://www.safework.nsw.gov.au/licences-and-registrations/white-cards) | 건설 일 전 필수, 전국 인정, 2년 이상 건설 일을 안 하면 무효 |
| RSA | [NSW Government](https://www.nsw.gov.au/business-and-economy/liquor-and-gaming/training/rsa) | NSW에서 술 판매·서빙에 RSA 카드 필요, 5년마다 재교육 |
| 로드워디·세이프티 인증서 | [VicRoads](https://www.vicroads.vic.gov.au/registration/roadworthiness/), [QLD](https://www.qld.gov.au/transport/registration/roadworthy) | VIC는 명의 이전에 RWC, QLD는 팔기 전(딜러 제외) 세이프티 인증서 |
| 그린 슬립(CTP) | [SIRA NSW](https://www.sira.nsw.gov.au/motor/compulsory-third-party-motor-vehicle-insurance-green-slips) | 등록 전 필수, 사람 부상 보상, 차 수리비는 보장 안 함 |

## 다시 확인할 것

- 커뮤니티 사이트 접속과 운영 여부(직접 열어 확인)
- 대사관 게시판에 2026-07 "비자 연령 상향 안내"가 있다. 내용을 확인해 가이드에 반영할지 정한다.
