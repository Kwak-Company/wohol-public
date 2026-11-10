import { GUIDE_COMMENT_MAX_LENGTH } from '@whol/contracts';
import { bad } from '../errors';

/** 웹 가이드 파일 이름과 같은 규칙(apps/web/lib/guides.ts). */
export const GUIDE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const GUIDE_SLUG_MAX = 80;
export const VIEW_SLUGS_MAX = 50;
export const COMMENTS_PAGE_SIZE = 200;
export { GUIDE_COMMENT_MAX_LENGTH };

/** 무작위 방문자 쿠키. 조회 중복 제거에만 쓰고 원본 값은 저장하지 않는다. */
export const VISITOR_COOKIE = 'wohol_vid';
export const VISITOR_COOKIE_MAX_AGE_MS = 365 * 86_400_000;
export const VISITOR_VALUE = /^[A-Za-z0-9_-]{43}$/;

/** 검색 로봇·링크 미리보기·자동화 도구로 보이는 User-Agent. 조회수에 넣지 않는다. */
export const BOT_USER_AGENT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|pingdom|curl|wget|python|axios|node-fetch|go-http|java\//i;

export function guideSlug(value: unknown, field = 'slug'): string {
  if (typeof value !== 'string' || value.length > GUIDE_SLUG_MAX || !GUIDE_SLUG.test(value)) {
    throw bad(field, 'invalid guide slug');
  }
  return value;
}
