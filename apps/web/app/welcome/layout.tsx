import type { Metadata } from 'next';

// 로그인한 회원만 쓰는 화면이라 검색에 노출하지 않는다.
export const metadata: Metadata = {
  title: '가입 정보 입력 | 워홀닷컴',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
