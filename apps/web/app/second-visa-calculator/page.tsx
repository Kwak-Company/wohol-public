import type { Metadata } from 'next';
import Link from 'next/link';
import { canberraToday } from '../../lib/second-visa/calculator';
import {
  KEY_DATES,
  POLICY_GUIDE_PATH,
  POLICY_SUMMARY,
  RULES_CHECKED_ON,
  SOURCES,
} from '../../lib/second-visa/rules';
import SiteShell from '../site-shell';
import Calculator from './calculator';
import {
  formatMonthDay,
  formatShortDate,
  groupKeyDatesByYear,
  isStale,
  splitKeyDateLabel,
} from './format';
import SourceLinks from './source-links';
import '../form-page.css';
import './calculator.css';

// 공개 안내(제도 요약·근거)는 HTML에 넣고, 계산은 브라우저에서 한다(PRD 6.5).
// "최근 확인 전" 표시가 날짜에 따라 바뀌므로 하루마다 다시 만든다.
export const revalidate = 86400;

const TITLE = '세컨·써드 비자 근무일 계산기 (88일·120일·179일)';
const DESCRIPTION =
  '근무 기간을 넣으면 세컨 88일·120일, 써드 179일 기준으로 인정 일수와 남은 일수를 계산해요. 2027년 2월 28일 마감 전 바로 신청할 수 있는지, 3월 1일부터 등록·초청 후 세컨 120일을 채울 수 있는지 확인하세요.';

export const metadata: Metadata = {
  title: `${TITLE} | 워홀닷컴`,
  description: DESCRIPTION,
  openGraph: { type: 'website', title: '세컨·써드 비자 근무일 계산기', description: DESCRIPTION },
};

export default function SecondVisaCalculatorPage() {
  const today = canberraToday(new Date());
  const sources = Object.values(SOURCES);
  const keyDateYears = groupKeyDatesByYear(KEY_DATES);
  const nextKeyDateId = KEY_DATES.find((item) => item.date >= today)?.id;

  return (
    <SiteShell>
      <header className="form-hero calc-hero">
        <span className="calc-eyebrow">세컨 88일 · 120일 · 써드 179일</span>
        <h1>세컨·써드 비자 근무일 계산기</h1>
        <p className="calc-hero-lead">근무 기간을 넣으면 남은 일수를 알려드려요</p>
      </header>

      <main className="calc-main">
        <section className="calc-section calc-policy" aria-labelledby="calc-policy-title">
          <div className="calc-section-head">
            <span className="calc-section-eyebrow">CHANGES</span>
            <h2 id="calc-policy-title">2027년 3월부터 세컨·써드 제도가 바뀌어요</h2>
          </div>
          <div className="calc-policy-grid">
            <ol className="calc-policy-lines">
              {POLICY_SUMMARY.map((line) => (
                <li key={line.id}>
                  <p>{line.text}</p>
                  <SourceLinks ids={[line.sourceId]} />
                </li>
              ))}
            </ol>
            <div className="calc-dates">
              <h3>주요 날짜</h3>
              {keyDateYears.map(([year, items]) => (
                <div className="calc-dates-year" key={year}>
                  <span className="calc-dates-year-label">{year}년</span>
                  <ol className="calc-timeline">
                    {items.map((item) => {
                      const state =
                        item.date < today
                          ? 'past'
                          : item.id === nextKeyDateId
                            ? 'next'
                            : 'upcoming';
                      const { title, note } = splitKeyDateLabel(item.label);
                      return (
                        <li key={item.id} className={`calc-timeline-item is-${state}`}>
                          <time dateTime={item.date}>{formatMonthDay(item.date)}</time>
                          <span className="calc-timeline-text">
                            <span className="calc-timeline-title">
                              {title}
                              {state === 'next' && (
                                <span className="calc-timeline-badge">다음 일정</span>
                              )}
                              {state === 'past' && <span className="calc-timeline-past">지남</span>}
                            </span>
                            {note && <span className="calc-timeline-note">{note}</span>}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
              <SourceLinks ids={[...new Set(KEY_DATES.map((item) => item.sourceId))]} />
            </div>
          </div>
          <Link href={POLICY_GUIDE_PATH} className="calc-guide-link">
            자세한 제도 안내 보기 →
          </Link>
        </section>

        <Calculator />

        <section className="calc-section calc-basis" aria-labelledby="calc-basis-title">
          <div className="calc-section-head">
            <span className="calc-section-eyebrow">SOURCES</span>
            <h2 id="calc-basis-title">이 계산기의 근거</h2>
          </div>
          <p className="calc-basis-lead">
            이 계산기는 호주 이민성(Department of Home Affairs) 공식 안내를 근거로 만들었습니다.
            마지막 확인일: {RULES_CHECKED_ON}
          </p>
          <ul className="calc-basis-list">
            {sources.map((source) => {
              const stale = isStale(source.checkedOn, today);
              return (
                <li key={source.id}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.title}
                  </a>
                  <span className="calc-basis-meta">
                    페이지 갱신일 {formatShortDate(source.pageUpdated)} · 확인일{' '}
                    {formatShortDate(source.checkedOn)}
                    {stale && <span className="calc-stale">최근 확인 전</span>}
                  </span>
                  <span className="calc-basis-summary">{source.summary}</span>
                </li>
              );
            })}
          </ul>
          {sources.some((source) => isStale(source.checkedOn, today)) && (
            <p className="calc-stale-note">
              확인한 지 30일이 지난 자료가 있어요. 공식 안내에서 최신 내용을 확인하세요.
            </p>
          )}
          <p className="calc-disclaimer">
            참고용이에요. 승인을 보장하지 않아요. 법률 자문이 아니며, 등록과 신청은 공식
            ImmiAccount에서만 할 수 있어요.
          </p>
        </section>
      </main>
    </SiteShell>
  );
}
