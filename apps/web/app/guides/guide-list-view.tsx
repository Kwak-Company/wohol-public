'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ListViewCount } from './view-count';

export type GuideListItem = {
  slug: string;
  title: string;
  description: string;
  notice: string | null;
  stale: boolean;
};

export type GuideListGroup = {
  category: string;
  label: string;
  items: GuideListItem[];
};

const ALL = 'all';

/**
 * 카테고리별 한 줄 목록과 필터 칩.
 * 첫 HTML에는 모든 글이 들어가고(검색 노출), 필터는 브라우저에서만 동작한다.
 * 고른 카테고리는 주소의 `?c=`에 남겨 공유할 수 있게 한다.
 */
export default function GuideListView({ groups }: { groups: GuideListGroup[] }) {
  const [selected, setSelected] = useState(ALL);
  const slugs = groups.flatMap((group) => group.items.map((item) => item.slug));
  const total = slugs.length;

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('c');
    if (value && groups.some((group) => group.category === value)) setSelected(value);
  }, [groups]);

  function choose(category: string) {
    setSelected(category);
    const url = new URL(window.location.href);
    if (category === ALL) url.searchParams.delete('c');
    else url.searchParams.set('c', category);
    window.history.replaceState(null, '', url);
  }

  const chips = [{ category: ALL, label: '전체', count: total }].concat(
    groups.map((group) => ({ ...group, count: group.items.length })),
  );

  return (
    <>
      <div className="guide-filter" role="group" aria-label="카테고리로 거르기">
        {chips.map((chip) => (
          <button
            key={chip.category}
            type="button"
            className="guide-filter-chip"
            aria-pressed={selected === chip.category}
            onClick={() => choose(chip.category)}
          >
            {chip.label}
            <span className="guide-filter-count">{chip.count}</span>
          </button>
        ))}
      </div>

      {groups.map((group) => (
        <section
          key={group.category}
          className="guide-group"
          aria-labelledby={`guide-group-${group.category}`}
          hidden={selected !== ALL && selected !== group.category}
        >
          <h2 id={`guide-group-${group.category}`}>{group.label}</h2>
          <ul className="guide-rows">
            {group.items.map((item) => (
              <li key={item.slug}>
                <Link href={`/guides/${item.slug}`} className="guide-row">
                  <span className="guide-row-text">
                    <span className="guide-row-title">
                      {item.title}
                      {item.notice && <span className="guide-notice">{item.notice}</span>}
                      {item.stale && <span className="guide-stale">최근 확인 전</span>}
                    </span>
                    <span className="guide-row-desc">{item.description}</span>
                  </span>
                  <span className="guide-row-meta">
                    <ListViewCount slug={item.slug} slugs={slugs} />
                    <span className="guide-row-arrow" aria-hidden="true">
                      ›
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
