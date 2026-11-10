import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  formatDate,
  GUIDE_CATEGORIES,
  isStale,
  loadGuides,
  oldestCheckedOn,
  renderGuideBody,
} from '../../../lib/guides';
import SiteShell from '../../site-shell';
import Comments from '../comments';
import GuideChecklist from '../guide-checklist';
import { DetailViewCount } from '../view-count';
import '../../form-page.css';
import '../guides.css';

// 가이드는 빌드 시점에 정적 HTML로 만든다(ADR-013). 없는 주소는 404다.
export const dynamicParams = false;

type Params = Promise<{ slug: string }>;

function findGuide(slug: string) {
  return loadGuides().find((guide) => guide.slug === slug);
}

export function generateStaticParams() {
  return loadGuides().map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const guide = findGuide((await params).slug);
  if (!guide) return {};
  return {
    title: `${guide.seoTitle ?? guide.title} | 워홀닷컴`,
    description: guide.description,
    openGraph: { type: 'article', title: guide.title, description: guide.description },
  };
}

export default async function GuideDetail({ params }: { params: Params }) {
  const guide = findGuide((await params).slug);
  if (!guide) notFound();

  // 본문은 운영자가 저장소에 커밋한 Markdown이다. 사용자 입력이 아니다.
  const html = renderGuideBody(guide.body);
  const checkedOn = oldestCheckedOn(guide);
  const stale = isStale(checkedOn);

  return (
    <SiteShell>
      <header className="form-hero guide-hero">
        <Link href="/guides" className="eyebrow guide-back">
          궁금한 워홀 정보 · {GUIDE_CATEGORIES[guide.category]}
        </Link>
        <h1>{guide.title}</h1>
        <p className="guide-hero-lead">{guide.description}</p>
        <p className="guide-hero-meta">
          <span>공식 자료 확인 {formatDate(checkedOn)}</span>
          <DetailViewCount slug={guide.slug} />
        </p>
      </header>
      <main className="guide-detail-main">
        <article className="doc-card guide-article">
          <div className="guide-body" dangerouslySetInnerHTML={{ __html: html }} />
          <GuideChecklist slug={guide.slug} />

          <section className="guide-sources" aria-labelledby="guide-sources-title">
            <h2 id="guide-sources-title">
              이 글의 근거
              {stale && <span className="guide-stale">최근 확인 전</span>}
            </h2>
            {stale && (
              <p className="guide-stale-note">
                공식 자료를 확인한 지 30일이 지났습니다. 아래 공식 안내에서 최신 내용을 확인하세요.
              </p>
            )}
            <ul>
              {guide.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.title}
                  </a>
                  <span>
                    페이지 갱신일{' '}
                    {source.pageUpdatedOn ? formatDate(source.pageUpdatedOn) : '표시 없음'} · 확인일{' '}
                    {formatDate(source.checkedOn)}
                    {source.note && ` · ${source.note}`}
                  </span>
                </li>
              ))}
            </ul>
            {guide.community && (
              <p className="guide-community-source">
                <strong>경험자 이야기</strong> 호주 워홀 경험자·준비자들이 {guide.community.period}
                에 나눈 질문과 답변(이 주제를 물은 사람 약 {guide.community.askers}명)을{' '}
                {formatDate(guide.community.analyzedOn)}에 정리했어요. 개인 경험이라 사람마다 다를
                수 있어요.
              </p>
            )}
            <p className="guide-disclaimer">
              참고용 정보이며 법률·세무 자문이 아닙니다. 공식 안내를 확인하세요.
            </p>
          </section>

          <nav className="guide-related" aria-label="관련 기능">
            <Link href="/#status">비자 승인 현황 보기</Link>
            <Link href="/guides">다른 워홀 정보 보기</Link>
          </nav>

          <Comments slug={guide.slug} />
        </article>
      </main>
    </SiteShell>
  );
}
