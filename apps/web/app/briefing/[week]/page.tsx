import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadBriefings } from '../../../lib/briefings';
import SiteShell from '../../site-shell';
import { BriefingIssue } from '../briefing-issue';
import '../../form-page.css';
import '../../guides/guides.css';
import '../briefing.css';

// 각 회는 빌드 시점에 정적 HTML로 만든다(ADR-017). 없는 날짜는 404다.
export const dynamicParams = false;

type Params = Promise<{ week: string }>;

function findBriefing(week: string) {
  return loadBriefings().find((briefing) => briefing.week === week);
}

export function generateStaticParams() {
  return loadBriefings().map((briefing) => ({ week: briefing.week }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const briefing = findBriefing((await params).week);
  if (!briefing) return {};
  return {
    title: `${briefing.title} | 워홀닷컴`,
    description: briefing.summary,
    openGraph: { type: 'article', title: briefing.title, description: briefing.summary },
  };
}

export default async function BriefingWeek({ params }: { params: Params }) {
  const briefing = findBriefing((await params).week);
  if (!briefing) notFound();

  return (
    <SiteShell>
      <main className="guide-detail-main news-main">
        <BriefingIssue briefing={briefing} backLink />
        <nav className="guide-related briefing-nav" aria-label="다른 화면">
          <Link href="/briefing">최신 호주 뉴스 보기</Link>
          <Link href="/guides">궁금한 워홀 정보 보기</Link>
        </nav>
      </main>
    </SiteShell>
  );
}
