'use client';
// 브리핑 GA4 이벤트를 보내는 작은 클라이언트 컴포넌트들. 화면 내용은 서버에서 정적 HTML로 만든다.
import Link from 'next/link';
import { useEffect } from 'react';
import { BRIEFING_EVENTS, trackEvent } from '../../lib/analytics';

/** 회 화면이 보일 때 `briefing_view`를 한 번 보낸다. */
export function BriefingViewTracker({ week }: { week: string }) {
  useEffect(() => {
    trackEvent(BRIEFING_EVENTS.view, { week });
  }, [week]);
  return null;
}

/** 원문 링크. 새 탭으로 열고 `briefing_source_click`을 보낸다. */
export function BriefingSourceLink({
  week,
  tier,
  href,
  children,
}: {
  week: string;
  tier: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent(BRIEFING_EVENTS.sourceClick, { week, tier })}
    >
      {children}
    </a>
  );
}

/** 사이트 내부 관련 화면 링크. `briefing_related_click`을 보낸다. */
export function BriefingRelatedLink({
  week,
  href,
  className,
  children,
}: {
  week: string;
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => trackEvent(BRIEFING_EVENTS.relatedClick, { week, target: href })}
    >
      {children}
    </Link>
  );
}

/** 기사 화면이 보일 때 `briefing_article_view`를 한 번 보낸다. */
export function BriefingArticleViewTracker({
  week,
  slug,
  tier,
}: {
  week: string;
  slug: string;
  tier: string;
}) {
  useEffect(() => {
    trackEvent(BRIEFING_EVENTS.articleView, { week, slug, tier });
  }, [week, slug, tier]);
  return null;
}
