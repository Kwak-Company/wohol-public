'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { API_URLS } from '@whol/contracts';
import { logout } from './logout';

/**
 * 계정 메뉴. 로그아웃 상태면 로그인, 로그인 상태면 마이페이지와 로그아웃을 보여준다.
 * 모바일 헤더는 폭이 좁아 로그아웃을 숨기고, 마이페이지 안의 로그아웃 버튼을 쓴다.
 */
export default function AuthNav({ pathname }: { pathname: string }) {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch(API_URLS.users.me, { credentials: 'include' });
        if (active && response.ok) setLoggedIn(true);
      } catch {
        /* stay logged out */
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const linkClass = (active: boolean) => `nav-link${active ? ' active' : ''}`;

  return (
    <div className="nav-account">
      {loggedIn ? (
        <>
          <Link
            href="/account"
            className={linkClass(pathname.startsWith('/account'))}
            aria-current={pathname.startsWith('/account') ? 'page' : undefined}
          >
            마이페이지
          </Link>
          <button type="button" className="nav-link nav-logout" onClick={logout}>
            로그아웃
          </button>
        </>
      ) : (
        <Link
          href="/login"
          className={linkClass(pathname === '/login')}
          aria-current={pathname === '/login' ? 'page' : undefined}
        >
          로그인
        </Link>
      )}
    </div>
  );
}
