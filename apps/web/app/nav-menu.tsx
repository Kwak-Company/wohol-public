'use client';
import { Fragment, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AuthNav from './auth-nav';

type PageLink = { href: string; label: string; match: (path: string) => boolean };

/** 페이지 메뉴. 메뉴와 메뉴 사이마다 얇은 세로선을 둔다. */
const PAGE_LINKS: PageLink[] = [
  { href: '/', label: '승인 현황', match: (path) => path === '/' },
  {
    href: '/guides/apply-417',
    label: '신청 따라하기',
    match: (path) => path.startsWith('/guides/apply-417'),
  },
  {
    href: '/second-visa-calculator',
    label: '근무일 계산기',
    match: (path) => path.startsWith('/second-visa-calculator'),
  },
  { href: '/briefing', label: '호주 뉴스', match: (path) => path.startsWith('/briefing') },
  {
    href: '/guides',
    label: '워홀 정보',
    match: (path) => path.startsWith('/guides') && !path.startsWith('/guides/apply-417'),
  },
  { href: '/links', label: '링크 모음', match: (path) => path.startsWith('/links') },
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
        {PAGE_LINKS.map(({ href, label, match }, index) => {
          const active = match(pathname);
          return (
            <Fragment key={href}>
              {index > 0 ? <span className="nav-divider" aria-hidden="true" /> : null}
              <Link
                href={href}
                className={`nav-link${active ? ' active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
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
