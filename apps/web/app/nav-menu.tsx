'use client';
import { Fragment, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AuthNav from './auth-nav';

type PageLink = {
  href: string;
  label: string;
  /** public/emoji 아래 Fluent Emoji 3D 파일 이름 (MIT, microsoft/fluentui-emoji) */
  emoji: string;
  match: (path: string) => boolean;
};

/**
 * 페이지 메뉴. 메뉴와 메뉴 사이마다 얇은 세로선을 둔다.
 * 순서: 첫 화면이자 핵심 기능인 승인 현황을 맨 앞에 두고, 나머지는 워홀러가 거치는 순서
 * (준비 → 신청 → 호주 생활 → 세컨 비자)대로 놓는다. 링크 모음은 어느 단계에나 쓰는 도구라 맨 끝이다.
 * 근거는 docs/개발/frontend/UI_GUIDE.md "상단 메뉴" 절에 적는다.
 */
const PAGE_LINKS: PageLink[] = [
  { href: '/', label: '승인 현황', emoji: 'bar-chart', match: (path) => path === '/' },
  {
    href: '/guides',
    label: '워홀 정보',
    emoji: 'kangaroo',
    match: (path) => path.startsWith('/guides') && !path.startsWith('/guides/apply-417'),
  },
  {
    href: '/guides/apply-417',
    label: '신청 따라하기',
    emoji: 'memo',
    match: (path) => path.startsWith('/guides/apply-417'),
  },
  {
    href: '/briefing',
    label: '호주 뉴스',
    emoji: 'newspaper',
    match: (path) => path.startsWith('/briefing'),
  },
  {
    href: '/second-visa-calculator',
    label: '세컨·써드 근무일 계산기',
    emoji: 'spiral-calendar',
    match: (path) => path.startsWith('/second-visa-calculator'),
  },
  { href: '/links', label: '링크 모음', emoji: 'link', match: (path) => path.startsWith('/links') },
];

/** 페이지 이동 메뉴와 계정 메뉴. 지금 보고 있는 페이지만 강조한다. */
export default function NavMenu() {
  const pathname = usePathname() ?? '';
  const pagesRef = useRef<HTMLDivElement>(null);

  // 좁은 화면에서는 페이지 메뉴가 가로로 넘어가므로, 현재 페이지 탭이 화면 밖이면 보이게 옮긴다.
  useEffect(() => {
    const container = pagesRef.current;
    const active = container?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!container || !active || container.scrollWidth <= container.clientWidth) return;
    const box = container.getBoundingClientRect();
    const tab = active.getBoundingClientRect();
    if (tab.left < box.left || tab.right > box.right - 32) {
      container.scrollLeft += tab.left - box.left - 14;
    }
  }, [pathname]);

  return (
    <div className="nav-menu">
      <div className="nav-pages" ref={pagesRef}>
        {PAGE_LINKS.map(({ href, label, emoji, match }, index) => {
          const active = match(pathname);
          return (
            <Fragment key={href}>
              {index > 0 ? <span className="nav-divider" aria-hidden="true" /> : null}
              <Link
                href={href}
                className={`nav-link${active ? ' active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- 64px 장식용 아이콘이라 최적화가 필요 없다. */}
                <img
                  className="nav-emoji"
                  src={`/emoji/${emoji}.png`}
                  alt=""
                  width={20}
                  height={20}
                />
                {label}
              </Link>
            </Fragment>
          );
        })}
      </div>
      <AuthNav pathname={pathname} />
    </div>
  );
}
