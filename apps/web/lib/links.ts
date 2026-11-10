// 링크 모음(/links) 데이터. 검색으로 바로 찾기 어려운, 워홀러가 실제로 많이 쓰는 사이트만 둔다.
// 공식 안내 링크는 각 가이드의 "이 글의 근거"에 둔다. 확인일은 docs/sources/useful-links.md.

export const LINK_GROUPS = {
  work: '일 구하기',
  housing: '집 구하기',
  community: '지역 한인 커뮤니티',
  chat: '워홀러 오픈채팅방',
} as const;
export type LinkGroup = keyof typeof LINK_GROUPS;

/**
 * 화면에서 잠시 숨기는 묶음. 링크 데이터는 지우지 않고 남겨 둔다.
 * 오픈채팅방은 2026-12-06 운영자 요청으로 숨김. 다시 보이게 하려면 여기서 빼면 된다.
 */
export const HIDDEN_LINK_GROUPS: readonly LinkGroup[] = ['chat'];

/** 화면에 보여줄 묶음(LINK_GROUPS 순서 유지) */
export const VISIBLE_LINK_GROUPS = (Object.keys(LINK_GROUPS) as LinkGroup[]).filter(
  (group) => !HIDDEN_LINK_GROUPS.includes(group),
);

export type UsefulLink = {
  group: LinkGroup;
  title: string;
  url: string;
  description: string;
  checkedOn: string;
};

const CHECKED = '2026-12-05';

export const USEFUL_LINKS: UsefulLink[] = [
  // 일 구하기
  {
    group: 'work',
    title: 'SEEK',
    url: 'https://www.seek.com.au/',
    description: '호주에서 가장 큰 구인 사이트. 호텔·리조트·공장 공고가 많아요',
    checkedOn: CHECKED,
  },
  {
    group: 'work',
    title: 'Indeed',
    url: 'https://au.indeed.com/',
    description: '구인 검색 사이트. 카페·식당·청소 공고도 많아요',
    checkedOn: CHECKED,
  },
  {
    group: 'work',
    title: 'Gumtree',
    url: 'https://www.gumtree.com.au/',
    description: '구인, 방, 중고차·중고 물건 게시판',
    checkedOn: CHECKED,
  },
  // 집 구하기
  {
    group: 'housing',
    title: 'Flatmates',
    url: 'https://flatmates.com.au/',
    description: '쉐어 매물 사이트. 외국인 쉐어를 찾을 때 많이 써요',
    checkedOn: CHECKED,
  },
  // 지역 한인 커뮤니티
  {
    group: 'community',
    title: '호주나라 (시드니)',
    url: 'https://www.hojunara.com/',
    description: '시드니 한인 커뮤니티. 쉐어·렌트, 구인구직, 사고팔기 게시판. 앱도 있어요',
    checkedOn: CHECKED,
  },
  {
    group: 'community',
    title: '호주바다 (멜버른)',
    url: 'https://www.hojubada.com/',
    description: '멜버른 한인 커뮤니티. 쉐어하우스·렌트 정보',
    checkedOn: CHECKED,
  },
  {
    group: 'community',
    title: '썬브리즈번 (브리즈번)',
    url: 'https://www.sunbrisbane.com/',
    description: '브리즈번 한인 커뮤니티',
    checkedOn: CHECKED,
  },
  {
    group: 'community',
    title: '퍼참 (퍼스, 다음 카페)',
    url: 'https://cafe.daum.net/aushome',
    description: '서호주 한인 카페. 가입 기간이 정해져 있어요(카페 공지 확인)',
    checkedOn: CHECKED,
  },
  {
    group: 'community',
    title: '케언즈로 가는 길 (케언즈, 다음 카페)',
    url: 'https://cafe.daum.net/_c21_/home?grpid=unq1',
    description: '케언즈 한인 카페. 숙소·렌트카·투어 정보',
    checkedOn: CHECKED,
  },
  // 워홀러 오픈채팅방 (운영자가 직접 받은 입장 링크)
  {
    group: 'chat',
    title: '꿀팁 저장소 2호점',
    url: 'https://open.kakao.com/o/gmDbuh2f',
    description: '워홀 정보·질문 오픈채팅방',
    checkedOn: CHECKED,
  },
  {
    group: 'chat',
    title: '구인·구직·쉐어 홍보 거래방',
    url: 'https://open.kakao.com/o/grFtzkeg',
    description: '구인, 구직, 개인 거래, 중고차, 쉐어하우스 홍보·거래 전용',
    checkedOn: CHECKED,
  },
  {
    group: 'chat',
    title: '호주 워홀러 거래 전용방',
    url: 'https://open.kakao.com/o/gH8tyXof',
    description: '워홀러끼리 물건 사고팔기',
    checkedOn: CHECKED,
  },
  {
    group: 'chat',
    title: '친목·모임방',
    url: 'https://open.kakao.com/o/gHMZ9TOf',
    description: '친목, 각종 모임',
    checkedOn: CHECKED,
  },
];

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** 링크 데이터 검사. 빌드와 check:guides에서 함께 쓴다. */
export function checkLinks(links: UsefulLink[] = USEFUL_LINKS): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  links.forEach((link, index) => {
    const label = `links[${index}] ${link.title}`;
    try {
      if (new URL(link.url).protocol !== 'https:') errors.push(`${label}: https 주소가 아니다`);
    } catch {
      errors.push(`${label}: 주소가 올바르지 않다`);
    }
    if (seen.has(link.url)) errors.push(`${label}: 같은 주소가 이미 있다`);
    seen.add(link.url);
    if (!(link.group in LINK_GROUPS)) errors.push(`${label}: 모르는 묶음`);
    if (!link.title.trim() || !link.description.trim()) errors.push(`${label}: 제목·설명이 비었다`);
    if (!DATE.test(link.checkedOn)) errors.push(`${label}: checkedOn은 YYYY-MM-DD다`);
  });
  return errors;
}
