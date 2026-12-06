import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  articlePath,
  loadBriefings,
  orderedItems,
  readingMinutes,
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
      <main className="guide-detail-main news-main">
        <nav className="news-back" aria-label="이 기사가 실린 회">
          <Link href={`/briefing/${week}`}>‹ {briefing.title}</Link>
        </nav>

        {/* 뉴스앱형 기사 카드(2026-12-07 운영자 결정, C안): 분류·날짜 → 제목 → 핵심 요약 → 본문 → 원문 */}
        <article className="news-card">
          <p className="news-meta">
            <span className="news-chip">{item.category}</span>
            <time dateTime={briefing.publishedOn}>{briefing.publishedOn.replaceAll('-', '.')}</time>
            <span aria-hidden="true">·</span>
            <span>{readingMinutes(item.article)}분 읽기</span>
          </p>
          <h1 className="news-title">{item.title}</h1>

          <section className="news-keypoints" aria-labelledby="news-keypoints-title">
            <h2 id="news-keypoints-title">핵심 요약</h2>
            <ul>
              {item.keyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>

          <div className="guide-body news-body" dangerouslySetInnerHTML={{ __html: html }} />

          {item.related && (
            <BriefingRelatedLink week={week} href={item.related.href} className="news-related">
              <span>{item.related.label}</span>
              <span className="news-related-arrow" aria-hidden="true">
                →
              </span>
            </BriefingRelatedLink>
          )}

          <section className="news-sources" aria-labelledby="news-sources-title">
            <h2 id="news-sources-title">원문</h2>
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
            <p>
              {formatDate(briefing.publishedOn)} 기준으로 정리한 내용이에요. 법률·세무 자문이 아니니
              최신 내용은 원문에서 확인하세요.
            </p>
          </section>
        </article>

        {others.length > 0 && (
          <section className="briefing-past news-others" aria-labelledby="news-others-title">
            <h2 id="news-others-title">이번 주 다른 뉴스</h2>
            <ul className="guide-rows">
              {others.map((entry) => (
                <li key={entry.slug}>
                  <Link href={articlePath(week, entry.slug)} className="guide-row">
                    <span className="guide-row-text">
                      <span className="guide-row-title">{entry.title}</span>
                      <span className="guide-row-desc">{entry.summary}</span>
                    </span>
                    <span className="guide-row-meta">
                      <span>{entry.category}</span>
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
