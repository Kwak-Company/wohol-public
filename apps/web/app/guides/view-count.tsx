'use client';
import { useEffect, useState } from 'react';
import { API_URLS, type GuideViewCounts } from '@whol/contracts';
import { apiData, formatCount } from './guide-api';

/** 이보다 적은 조회수는 화면에 보여주지 않는다(PRD G5, 2026-12-05 운영자 결정). */
export const MIN_VISIBLE_VIEWS = 20;

// 목록의 카드들이 한 번의 요청을 같이 쓴다.
const pending = new Map<string, Promise<Record<string, number>>>();

function loadCounts(slugs: readonly string[]): Promise<Record<string, number>> {
  const key = slugs.join(',');
  let request = pending.get(key);
  if (!request) {
    request = fetch(API_URLS.guides.views(slugs), { credentials: 'include' })
      .then((response) => apiData<GuideViewCounts>(response))
      .then((data) => data.counts);
    request.catch(() => pending.delete(key));
    pending.set(key, request);
  }
  return request;
}

/** 목록 카드용. 실패하면 아무것도 보여주지 않는다. */
export function ListViewCount({ slug, slugs }: { slug: string; slugs: readonly string[] }) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    loadCounts(slugs)
      .then((counts) => active && setCount(counts[slug] ?? 0))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [slug, slugs]);
  if (count === null || count < MIN_VISIBLE_VIEWS) return null;
  return <span className="guide-views">조회 {formatCount(count)}</span>;
}

/** 상세용. 조회를 한 번 기록한 뒤 숫자를 받아 보여준다. */
export function DetailViewCount({ slug }: { slug: string }) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await fetch(API_URLS.guides.viewsBySlug(slug), { method: 'POST', credentials: 'include' });
      } catch {
        /* 기록 실패는 숫자 표시만 막지 않는다 */
      }
      try {
        const response = await fetch(API_URLS.guides.views([slug]), { credentials: 'include' });
        const data = await apiData<GuideViewCounts>(response);
        if (active) setCount(data.counts[slug] ?? 0);
      } catch {
        /* 숫자만 숨긴다 */
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);
  if (count === null || count < MIN_VISIBLE_VIEWS) return null;
  return <span className="guide-views">조회 {formatCount(count)}</span>;
}
