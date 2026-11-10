import Image from 'next/image';
import Link from 'next/link';
import { API_URLS } from '@whol/contracts';
import NavMenu from './nav-menu';
import './site.css';

export const REGISTER_URL = `${API_URLS.auth.kakaoStart}?returnTo=/cases/new`;
export const LOGIN_URL = `${API_URLS.auth.kakaoStart}?returnTo=/welcome`;

export default function SiteShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="landing-shell">
      <div className="landing-site">
        <nav className="top-nav" aria-label="주 메뉴">
          <Link href="/" className="nav-logo" aria-label="워홀닷컴 홈">
            <Image src="/warhol-logo.png" alt="워홀닷컴" width={150} height={66} priority />
          </Link>
          <NavMenu />
          <a href={REGISTER_URL} className="nav-cta">
            내 사례 등록
          </a>
        </nav>
        {children}
        <footer className="site-footer">
          <Link href="/feedback">피드백 보내기</Link>
          <Link href="/privacy">개인정보처리방침</Link>
        </footer>
      </div>
    </div>
  );
}
