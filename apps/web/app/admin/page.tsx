import type { Metadata } from 'next';
import SiteShell from '../site-shell';
import '../form-page.css';
import AdminView from './admin-view';

export const metadata: Metadata = {
  title: '관리자 | 워홀닷컴',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <SiteShell>
      <header className="form-hero">
        <span className="eyebrow">워홀닷컴 운영</span>
        <h1>관리자 현황</h1>
      </header>
      <AdminView />
    </SiteShell>
  );
}
