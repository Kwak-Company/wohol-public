import Link from 'next/link';
import { formatDate } from '../../lib/content-common';
import { articlePath, type Briefing, orderedItems, renderBriefingNote } from '../../lib/briefings';
import { BriefingRelatedLink, BriefingViewTracker } from './briefing-tracking';

/** 파란 헤더: 작은 글씨(목록으로 가는 링크 또는 기능 이름), 회 제목, 한 줄 요약, 기준일. */
export function BriefingHero({ briefing, backLink }: { briefing: Briefing; backLink: boolean }) {
  return (
    <header className="form-hero guide-hero briefing-hero">
      {backLink ? (
        <Link href="/briefing" className="eyebrow guide-back">
          호주 뉴스
        </Link>
      ) : (
        <span className="eyebrow">호주 뉴스</span>
      )}
      <h1>{briefing.title}</h1>
      <p className="guide-hero-lead">{briefing.summary}</p>
      <p className="guide-hero-meta">
        <span>{formatDate(briefing.publishedOn)} 기준</span>
      </p>
    </header>
  );
}

/** 한 회의 본문. 고지 → 뉴스 한 목록(한 줄 행, 누르면 기사 페이지) → 다가오는 일정 → 운영자 한마디. */
export function BriefingIssue({ briefing }: { briefing: Briefing }) {
  const { week } = briefing;
  // 운영자 한마디는 운영자가 저장소에 커밋한 Markdown이다. 사용자 입력이 아니다.
  const note = renderBriefingNote(briefing.body);

  return (
    <article className="briefing-issue">
      <BriefingViewTracker week={week} />
      <p className="briefing-notice" role="note">
        {briefing.publishedOn} 기준으로 정리한 소식입니다. 자세한 내용은 원문을 확인하세요.
      </p>

      {/* 분류 제목 없이 한 목록으로 보여준다. 순서는 파일의 등급(must → life → big)을 따른다. */}
      <section className="guide-group briefing-group" aria-labelledby={`briefing-${week}-news`}>
        <h2 id={`briefing-${week}-news`}>이번 주 뉴스</h2>
        <ul className="guide-rows">
          {orderedItems(briefing).map((item) => (
            <li key={item.slug}>
              <Link href={articlePath(week, item.slug)} className="guide-row">
                <span className="guide-row-text">
                  <span className="guide-row-title">{item.title}</span>
                  <span className="guide-row-desc">{item.summary}</span>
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

      {briefing.upcoming.length > 0 && (
        <section
          className="guide-group briefing-group"
          aria-labelledby={`briefing-${week}-upcoming`}
        >
          <h2 id={`briefing-${week}-upcoming`}>다가오는 일정</h2>
          <ul className="guide-rows">
            {briefing.upcoming.map((entry) => {
              const content = (
                <>
                  <span className="guide-row-text">
                    <span className="guide-row-title briefing-upcoming-title">{entry.label}</span>
                  </span>
                  <span className="guide-row-meta">
                    <time dateTime={entry.date}>{formatDate(entry.date)}</time>
                    {entry.href && (
                      <span className="guide-row-arrow" aria-hidden="true">
                        ›
                      </span>
                    )}
                  </span>
                </>
              );
              return (
                <li key={`${entry.date}-${entry.label}`}>
                  {entry.href ? (
                    <BriefingRelatedLink week={week} href={entry.href} className="guide-row">
                      {content}
                    </BriefingRelatedLink>
                  ) : (
                    <div className="guide-row briefing-row-static">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {note && (
        <section className="guide-group briefing-group" aria-labelledby={`briefing-${week}-note`}>
          <h2 id={`briefing-${week}-note`}>운영자 한마디</h2>
          <div className="briefing-note guide-body" dangerouslySetInnerHTML={{ __html: note }} />
        </section>
      )}
    </article>
  );
}
