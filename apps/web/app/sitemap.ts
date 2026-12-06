import type { MetadataRoute } from 'next';
import { loadBriefings } from '../lib/briefings';
import { loadGuides } from '../lib/guides';
import { SITE_URL } from '../lib/site';

/** 검색에 노출할 공개 페이지만 담는다. 로그인·입력·관리자 화면은 넣지 않는다. */
export default function sitemap(): MetadataRoute.Sitemap {
  const guides = loadGuides();
  const latestGuide = guides
    .map((guide) => guide.publishedOn)
    .sort()
    .at(-1);
  // 최신순으로 정렬돼 있다(lib/briefings.ts).
  const briefings = loadBriefings();

  return [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    {
      url: `${SITE_URL}/guides`,
      lastModified: latestGuide,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...guides.map((guide) => ({
      url: `${SITE_URL}/guides/${guide.slug}`,
      lastModified: guide.publishedOn,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    { url: `${SITE_URL}/second-visa-calculator`, changeFrequency: 'weekly', priority: 0.9 },
    ...(briefings.length > 0
      ? [
          {
            url: `${SITE_URL}/briefing`,
            lastModified: briefings[0].publishedOn,
            changeFrequency: 'weekly' as const,
            priority: 0.8,
          },
        ]
      : []),
    ...briefings.map((briefing) => ({
      url: `${SITE_URL}/briefing/${briefing.week}`,
      lastModified: briefing.publishedOn,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    // 기사마다 검색 제목이 따로 있으므로 각 기사 주소를 싣는다.
    ...briefings.flatMap((briefing) =>
      briefing.items.map((item) => ({
        url: `${SITE_URL}/briefing/${briefing.week}/${item.slug}`,
        lastModified: briefing.publishedOn,
        changeFrequency: 'monthly' as const,
        priority: 0.6,
      })),
    ),
    { url: `${SITE_URL}/links`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.1 },
  ];
}
