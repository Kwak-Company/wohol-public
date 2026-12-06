import Link from 'next/link';
import { formatDate } from '../../lib/content-common';
import { articlePath, type Briefing, orderedItems, renderBriefingNote } from '../../lib/briefings';
import { BriefingRelatedLink, BriefingViewTracker } from './briefing-tracking';

/** 한 회 화면(뉴스앱형, 2026-12-07 운영자 결정). 기사 페이지와 같은 760px 가운데 단이다.
 *  머리(호주 뉴스 · 회 제목 · 날짜) → 대표 기사 카드 → 나머지 기사 목록 → 다가오는 일정 → 운영자 한마디 → 고지. */
export function BriefingIssue({ briefing, backLink }: { briefing: Briefing; backLink: boolean }) {
  const { week } = briefing;
  // 운영자 한마디는 운영자가 저장소에 커밋한 Markdown이다. 사용자 입력이 아니다.
  const note = renderBriefingNote(briefing.body);
  // 순서는 파일의 등급(must → life → big)을 따르고, 맨 앞 기사를 크게 보여준다.
  const [lead, ...rest] = orderedItems(briefing);
  const date = briefing.publishedOn.replaceAll('-', '.');

  return (
    <article className="news-issue">
      <BriefingViewTracker week={week} />
      <header className="news-issue-head">
        {backLink ? (
          <Link href="/briefing" className="news-eyebrow">
            호주 뉴스
          </Link>
        ) : (
          <p className="news-eyebrow">호주 뉴스</p>
        )}
        <h1 className="news-issue-title">
          {/* eslint-disable-next-line @next/next/no-img-element -- 장식용 Fluent Emoji (MIT) */}
          <img
            className="news-issue-emoji"
            src="/emoji/newspaper.png"
            alt=""
            width={32}
            height={32}
          />
          {briefing.title}
        </h1>
        <p className="news-meta">
          <time dateTime={briefing.publishedOn}>{date}</time>
          <span aria-hidden="true">·</span>
          <span>뉴스 {briefing.items.length}개</span>
        </p>
      </header>

      {lead && (
        <Link href={articlePath(week, lead.slug)} className="news-card news-lead">
          <span className="news-meta">
            <span className="news-chip">{lead.category}</span>
            <time dateTime={briefing.publishedOn}>{date}</time>
          </span>
          <span className="news-lead-title">{lead.title}</span>
          <span className="news-lead-summary">{lead.summary}</span>
          <span className="news-lead-more">
            기사 읽기 <span aria-hidden="true">→</span>
          </span>
        </Link>
      )}

      {rest.length > 0 && (
        <ul className="news-card news-list" aria-label="이번 주 다른 뉴스">
          {rest.map((item) => (
            <li key={item.slug}>
              <Link href={articlePath(week, item.slug)} className="news-list-item">
                <span className="news-list-text">
                  <span className="news-chip">{item.category}</span>
                  <span className="news-list-title">{item.title}</span>
                  <span className="news-list-summary">{item.summary}</span>
                </span>
                <span className="news-list-arrow" aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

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

      <p className="briefing-notice" role="note">
        {formatDate(briefing.publishedOn)} 기준으로 정리한 소식이에요. 자세한 내용은 각 기사의
        원문을 확인하세요.
      </p>
    </article>
  );
}
