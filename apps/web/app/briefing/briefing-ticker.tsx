'use client';
// 홈 맨 위 띠. 최신 회 소식 제목을 3.5초마다 다음 것으로 넘긴다(PRD-weekly-briefing B4).
// 마우스를 올리거나 초점이 있으면 멈추고, 멈춤 버튼과 "움직임 줄이기" 설정을 따른다.
import Link from 'next/link';
import { useEffect, useState } from 'react';
// 클라이언트 컴포넌트라 node:fs를 쓰는 lib/briefings.ts에서는 타입만 가져온다.
import type { BriefingHeadline } from '../../lib/briefings';
import { BRIEFING_EVENTS, trackEvent } from '../../lib/analytics';

const INTERVAL_MS = 3500;

export default function BriefingTicker({
  week,
  headlines,
}: {
  week: string;
  headlines: BriefingHeadline[];
}) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const canRotate = headlines.length > 1 && !reducedMotion;
  const running = canRotate && !hovered && !focused && !stopped;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % headlines.length),
      INTERVAL_MS,
    );
    return () => window.clearInterval(timer);
  }, [running, headlines.length]);

  if (headlines.length === 0) return null;
  const current = headlines[index] ?? headlines[0];

  return (
    <aside
      className="briefing-ticker"
      aria-label="이번 주 호주 뉴스"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <Link
        href={`/briefing/${week}`}
        className="briefing-ticker-label"
        onClick={() =>
          trackEvent(BRIEFING_EVENTS.homeCardClick, { week, position: 'all', tier: 'all' })
        }
      >
        <span aria-hidden="true">📰</span> 호주 뉴스
      </Link>
      <div className="briefing-ticker-window">
        {/* 넘어갈 때마다 읽지 않도록 aria-live를 두지 않는다. 전체 목록은 왼쪽 링크로 간다. */}
        <Link
          key={current.slug}
          href={`/briefing/${week}/${current.slug}`}
          className={`briefing-ticker-item${canRotate ? ' is-animated' : ''}`}
          onClick={() =>
            trackEvent(BRIEFING_EVENTS.homeCardClick, {
              week,
              position: String(index + 1),
              tier: current.tier,
            })
          }
        >
          <span className="briefing-ticker-title">{current.title}</span>
        </Link>
      </div>
      {canRotate && (
        <span className="briefing-ticker-count" aria-hidden="true">
          {index + 1}/{headlines.length}
        </span>
      )}
      {canRotate && (
        <button
          type="button"
          className="briefing-ticker-toggle"
          onClick={() => setStopped((value) => !value)}
          aria-pressed={stopped}
          aria-label={stopped ? '소식 넘김 다시 시작' : '소식 넘김 멈추기'}
        >
          <span aria-hidden="true">{stopped ? '▶' : '❚❚'}</span>
        </button>
      )}
    </aside>
  );
}
