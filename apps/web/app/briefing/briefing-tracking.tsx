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

/** 홈 띠에서 `#must-1` 같은 주소로 들어오면 그 소식 행을 펼치고 보이게 한다. */
export function BriefingAnchorOpener() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const details = document.getElementById(id)?.querySelector('details');
      if (!details) return;
      details.open = true;
      details.scrollIntoView({ block: 'start' });
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);
  return null;
}
