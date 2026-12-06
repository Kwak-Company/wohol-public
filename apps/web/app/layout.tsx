import type { Metadata } from 'next';
import { GoogleAnalytics } from '@next/third-parties/google';
import { NAVER_SITE_VERIFICATION, SITE_URL } from '../lib/site';
import './global.css';

export const metadata: Metadata = {
  title: '호주 워홀 비자 승인 기간 현황 | 워홀닷컴',
  description:
    '호주 워킹홀리데이 비자, 언제 승인될까? 신청일별 실제 승인 사례로 지금 어디까지 승인됐는지 확인하세요. 세컨·써드 비자 근무일 계산기와 첫 일자리·세금·쉐어하우스 가이드도 있어요.',
  metadataBase: new URL(SITE_URL),
  verification: NAVER_SITE_VERIFICATION
    ? { other: { 'naver-site-verification': NAVER_SITE_VERIFICATION } }
    : undefined,
};
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  return (
    <html lang="ko">
      <body>{children}</body>
      {gaId && <GoogleAnalytics gaId={gaId} />}
    </html>
  );
}
