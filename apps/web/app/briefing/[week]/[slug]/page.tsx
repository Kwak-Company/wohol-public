import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  articlePath,
  loadBriefings,
  orderedItems,
  renderBriefingArticle,
} from '../../../../lib/briefings';
import { formatDate } from '../../../../lib/content-common';
import SiteShell from '../../../site-shell';
import {
  BriefingArticleViewTracker,
  BriefingRelatedLink,
  BriefingSourceLink,
} from '../../briefing-tracking';
import '../../../form-page.css';
import '../../../guides/guides.css';
import '../../briefing.css';

// 기사는 빌드 시점에 정적 HTML로 만든다(ADR-017). 없는 주소는 404다.
export const dynamicParams = false;

type Params = Promise<{ week: string; slug: string }>;

function findArticle(week: string, slug: string) {
  const briefing = loadBriefings().find((entry) => entry.week === week);
  const item = briefing?.items.find((entry) => entry.slug === slug);
  return briefing && item ? { briefing, item } : null;
}

export function generateStaticParams() {
  return loadBriefings().flatMap((briefing) =>
    briefing.items.map((item) => ({ week: briefing.week, slug: item.slug })),
  );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { week, slug } = await params;
  const found = findArticle(week, slug);
  if (!found) return {};
  const { briefing, item } = found;
  return {
    title: `${item.title} | 호주 뉴스 | 워홀닷컴`,
    description: item.summary,
    openGraph: {
      type: 'article',
      title: item.title,
      description: item.summary,
      publishedTime: briefing.publishedOn,
    },
  };
}

export default async function BriefingArticle({ params }: { params: Params }) {
  const { week, slug } = await params;
  const found = findArticle(week, slug);
  if (!found) notFound();
  const { briefing, item } = found;
  // 기사 본문은 운영자·예약 작업이 저장소에 커밋한 Markdown이다. 사용자 입력이 아니다.
  const html = renderBriefingArticle(item.article);
  const others = orderedItems(briefing).filter((entry) => entry.slug !== item.slug);

  return (
    <SiteShell>
      <BriefingArticleViewTracker week={week} slug={item.slug} tier={item.tier} />
      <header className="form-hero guide-hero briefing-hero">
        <Link href={`/briefing/${week}`} className="eyebrow guide-back">
          호주 뉴스 · {briefing.title}
        </Link>
        <h1>{item.title}</h1>
        <p className="guide-hero-lead">{item.summary}</p>
        <p className="guide-hero-meta">
          <span>{formatDate(briefing.publishedOn)} 기준</span>
        </p>
      </header>
      <main className="guide-detail-main">
        <article className="doc-card guide-article briefing-article">
          <div className="guide-body" dangerouslySetInnerHTML={{ __html: html }} />

          {item.related && (
            <BriefingRelatedLink week={week} href={item.related.href} className="briefing-related">
              {item.related.label} ›
            </BriefingRelatedLink>
          )}

          <section className="guide-sources" aria-labelledby="briefing-article-sources">
            <h2 id="briefing-article-sources">이 기사의 원문</h2>
            <ul>
              {item.sources.map((source) => (
                <li key={source.url}>
                  <BriefingSourceLink week={week} tier={item.tier} href={source.url}>
                    {source.title}
                  </BriefingSourceLink>
                  <span>
                    페이지 갱신일{' '}
                    {source.pageUpdatedOn ? formatDate(source.pageUpdatedOn) : '표시 없음'} · 확인일{' '}
                    {formatDate(source.checkedOn)}
                    {source.note && ` · ${source.note}`}
                  </span>
                </li>
              ))}
            </ul>
            <p className="guide-disclaimer">
              {formatDate(briefing.publishedOn)} 기준으로 정리한 내용이에요. 법률·세무 자문이 아니니
              최신 내용은 원문에서 확인하세요.
            </p>
          </section>
        </article>

        {others.length > 0 && (
          <section className="briefing-past" aria-labelledby="briefing-article-others">
            <h2 id="briefing-article-others">이번 주 다른 뉴스</h2>
            <ul className="guide-rows">
              {others.map((entry) => (
                <li key={entry.slug}>
                  <Link href={articlePath(week, entry.slug)} className="guide-row">
                    <span className="guide-row-text">
                      <span className="guide-row-title">{entry.title}</span>
                      <span className="guide-row-desc">{entry.summary}</span>
                    </span>
                    <span className="guide-row-meta">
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
