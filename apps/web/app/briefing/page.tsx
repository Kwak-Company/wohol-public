import type { Metadata } from 'next';
import Link from 'next/link';
import { loadBriefings } from '../../lib/briefings';
import { formatDate } from '../../lib/content-common';
import SiteShell from '../site-shell';
import { BriefingHero, BriefingIssue } from './briefing-issue';
import '../form-page.css';
import '../guides/guides.css';
import './briefing.css';

const DESCRIPTION =
  '호주 워킹홀리데이 중이거나 준비 중인 분이 알아야 할 이번 주 소식을 공식 원문 링크와 확인일을 붙여 정리했습니다.';

export function generateMetadata(): Metadata {
  const latest = loadBriefings()[0];
  return {
    title: '이번 주 호주 뉴스와 워홀 소식 | 워홀닷컴',
    description: latest ? `${latest.title} — ${latest.summary}` : DESCRIPTION,
  };
}

export default function BriefingIndex() {
  const [latest, ...past] = loadBriefings();

  if (!latest) {
    return (
      <SiteShell>
        <header className="form-hero guide-hero briefing-hero">
          <span className="eyebrow">호주 뉴스</span>
          <h1>호주 뉴스</h1>
          <p className="guide-hero-lead">{DESCRIPTION}</p>
        </header>
        <main className="guide-detail-main">
          <p className="briefing-empty">첫 브리핑을 준비하고 있어요. 곧 올라옵니다.</p>
        </main>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <BriefingHero briefing={latest} backLink={false} />
      <main className="guide-detail-main briefing-main">
        <BriefingIssue briefing={latest} />

        {past.length > 0 && (
          <section className="briefing-past" aria-labelledby="briefing-past-title">
            <h2 id="briefing-past-title">지난 소식</h2>
            <ul className="guide-rows">
              {past.map((briefing) => (
                <li key={briefing.week}>
                  <Link href={`/briefing/${briefing.week}`} className="guide-row">
                    <span className="guide-row-text">
                      <span className="guide-row-title">{briefing.title}</span>
                      <span className="guide-row-desc">{briefing.summary}</span>
                    </span>
                    <span className="guide-row-meta">
                      <time dateTime={briefing.publishedOn}>
                        {formatDate(briefing.publishedOn)}
                      </time>
                      <span className="guide-row-arrow" aria-hidden="true">
                        ›
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </SiteShell>
  );
}
