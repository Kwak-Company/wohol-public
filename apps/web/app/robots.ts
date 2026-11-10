import type { MetadataRoute } from 'next';
import { SITE_URL } from '../lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // 로그인·입력 화면은 막지 않고 noindex 메타 태그로 뺀다. 막으면 검색엔진이 noindex를 읽지 못해
      // 이미 색인된 /login 같은 주소가 결과에 남는다.
      disallow: ['/admin', '/api/'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
