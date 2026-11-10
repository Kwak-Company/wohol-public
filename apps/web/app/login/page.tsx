import type { Metadata } from 'next';
import SiteShell, { LOGIN_URL } from '../site-shell';
import '../form-page.css';

export const metadata: Metadata = {
  title: '로그인 | 워홀닷컴',
  robots: { index: false, follow: false },
};

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <SiteShell>
      <header className="form-hero">
        <span className="eyebrow">워홀닷컴 계정</span>
        <h1>로그인</h1>
      </header>
      <main className="form-main">
        <aside className="form-aside">
          <h2>로그인하고 워홀닷컴을 이용해요</h2>
          <p>비자 사례 등록은 로그인 후 원할 때 따로 할 수 있어요.</p>
        </aside>
        <div className="form-card">
          <p>카카오 계정으로 로그인해 보세요.</p>
          <a className="kakao-login" href={LOGIN_URL}>
            카카오로 로그인
          </a>
          {error === 'deleted' && (
            <p className="form-message" role="alert">
              탈퇴한 계정입니다. 계정을 되살리려면 문의해 주세요.
            </p>
          )}
          {error && error !== 'deleted' && (
            <p className="form-message" role="alert">
              카카오 로그인을 완료하지 못했습니다. 다시 시도해 주세요.
            </p>
          )}
        </div>
      </main>
    </SiteShell>
  );
}
