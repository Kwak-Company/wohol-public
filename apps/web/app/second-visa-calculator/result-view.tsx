'use client';
import type {
  CalculatorResult,
  OverallStatus,
  PeriodVerdict,
  RouteResult,
  RouteStatus,
} from '../../lib/second-visa/calculator';
import { DIRECT_ROUTE_DEADLINE, industryById, type Target } from '../../lib/second-visa/rules';
import type { PeriodDraft } from '../../lib/second-visa/storage';
import { formatDate, formatDays } from './format';
import EvidenceChecklist from './evidence-checklist';
import SourceLinks from './source-links';

// F7 결과 문구. "충족", "승인 가능" 같은 단정 표현은 쓰지 않는다.
const OVERALL_LABELS: Record<OverallStatus, string> = {
  met: '계산상 충족',
  short: '계산상 부족',
  check: '확인 필요',
};
const ROUTE_LABELS: Record<RouteStatus, string> = {
  met: '계산상 충족',
  short: '계산상 부족',
  check: '확인 필요',
  closed: '마감됨',
};
const VERDICT_LABELS: Record<PeriodVerdict, string> = {
  recognised: '인정',
  check: '확인 필요',
  not_recognised: '불인정',
};

/** 상태 아이콘: 채웠으면 체크, 마감이면 가로줄, 부족·확인 필요면 느낌표. 색은 CSS가 상태별로 정한다. */
function StatusIcon({ status }: { status: RouteStatus }) {
  return (
    <svg className="calc-summary-icon" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9" fill="currentColor" />
      {status === 'closed' ? (
        <path d="M6 10h8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      ) : status === 'met' ? (
        <path
          d="M6 10.4l2.6 2.6L14 7.6"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path d="M10 5.5v5.2M10 14.2v.1" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

// 기간 판정 → 상태 아이콘·색. 인정은 체크, 확인 필요는 주황 느낌표, 불인정·입력 오류는 빨간 느낌표.
const VERDICT_STATUS: Record<PeriodVerdict | 'error', RouteStatus> = {
  recognised: 'met',
  check: 'check',
  not_recognised: 'short',
  error: 'short',
};

function RouteCard({ route, target }: { route: RouteResult; target: Target }) {
  const isDirect = route.id === 'direct';
  const done = route.status === 'met';
  return (
    <article className={`calc-route status-${route.status}`}>
      <header>
        <h4>{route.label}</h4>
        <span className="calc-route-status">
          <StatusIcon status={route.status} />
          {ROUTE_LABELS[route.status]}
        </span>
      </header>
      <dl className="calc-route-facts">
        <div>
          <dt>필요 일수</dt>
          <dd>
            {route.requiredDays}일{' '}
            <small>(풀타임 주 5일이면 약 {route.workedDaysTarget}일 일하기)</small>
          </dd>
        </div>
        {route.status !== 'closed' && !done && (
          <div>
            <dt>남은 일수</dt>
            <dd>
              <strong>{route.remainingDays}일</strong>
            </dd>
          </div>
        )}
        {route.projectedDate && (
          <div>
            <dt>예상 날짜</dt>
            <dd>주 5일로 일하면 {formatDate(route.projectedDate)}에 채워요</dd>
          </div>
        )}
        <div>
          <dt>{isDirect ? '신청 마감' : '비자 만료일'}</dt>
          <dd>
            {route.deadline
              ? isDirect
                ? `${formatDate(route.deadline)} ${DIRECT_ROUTE_DEADLINE.time}(캔버라 시간)`
                : formatDate(route.deadline)
              : '비자 만료일을 넣으면 그 전에 채울 수 있는지 알려드려요'}
          </dd>
        </div>
      </dl>
      {route.status !== 'closed' && route.beforeDeadline !== null && (
        <p className={`calc-route-deadline${route.beforeDeadline ? ' ok' : ' late'}`}>
          {done
            ? route.beforeDeadline
              ? `계산상 기준을 채웠어요.${isDirect ? ' 마감 전에 신청을 접수해야 해요.' : ''}`
              : '계산상 기준은 채웠지만 비자 만료일이 지났어요.'
            : route.beforeDeadline
              ? `계산상 ${isDirect ? '마감' : '비자 만료일'} 전에 채울 수 있어요.`
              : `계산상 ${isDirect ? '마감' : '비자 만료일'} 전에 채우기 어려워요.`}
        </p>
      )}
      {route.reasons.length > 0 && (
        <ul className="calc-reasons">
          {route.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
      {!isDirect && target === 'second' && route.status !== 'closed' && (
        <p className="calc-route-note">
          3월 1일부터는 등록 후 추첨·초청을 받아야 신청할 수 있어요.
        </p>
      )}
      <SourceLinks ids={route.sourceIds} />
    </article>
  );
}

type ResultViewProps = {
  result: CalculatorResult;
  periods: PeriodDraft[];
  target: Target;
};

export default function ResultView({ result, periods, target }: ResultViewProps) {
  const primary = result.routes[result.primaryRoute];
  // 요약의 큰 줄: 부족하면 남은 일수, 채웠으면 채웠다는 사실
  const headline =
    result.overall === 'short'
      ? `${primary.remainingDays}일 더 필요해요`
      : result.overall === 'met'
        ? '계산상 기준을 채웠어요'
        : null;
  const overallNote =
    result.overall === 'met' ? '신청 전에 공식 안내를 한 번 더 확인하세요.' : null;
  const progress =
    primary.requiredDays > 0 ? Math.min(1, result.totalRecognisedDays / primary.requiredDays) : 0;
  const reasons =
    result.overall === 'short'
      ? result.overallReasons.filter((reason) => !reason.endsWith('일 더 필요해요.'))
      : result.overallReasons;

  return (
    <div className="calc-result-body">
      <div className={`calc-summary status-${result.overall}`} role="status">
        <p className="calc-summary-status">
          <StatusIcon status={result.overall} />
          <span>{OVERALL_LABELS[result.overall]}</span>
          <span className="calc-summary-basis">{primary.label} 기준</span>
        </p>
        {headline && <p className="calc-summary-headline">{headline}</p>}
        {overallNote && <p className="calc-summary-note">{overallNote}</p>}
        {primary.status !== 'closed' && primary.requiredDays > 0 && (
          <div className="calc-progress">
            <div
              className="calc-progress-track"
              role="progressbar"
              aria-label="필요 일수 대비 인정 일수"
              aria-valuemin={0}
              aria-valuemax={primary.requiredDays}
              aria-valuenow={Math.min(result.totalRecognisedDays, primary.requiredDays)}
            >
              <span style={{ width: `${progress * 100}%` }} />
            </div>
            <span className="calc-progress-text">
              <strong>{formatDays(result.totalRecognisedDays)}일</strong> / {primary.requiredDays}일
            </span>
          </div>
        )}
        {reasons.length > 0 && (
          <ul className="calc-reasons">
            {reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}
      </div>

      <dl className="calc-totals">
        <div>
          <dt>일한 날 합계</dt>
          <dd>{formatDays(result.totalWorkedDays)}일</dd>
        </div>
        <div>
          <dt>인정 일수(달력 일수)</dt>
          <dd className="calc-key">{formatDays(result.totalRecognisedDays)}일</dd>
        </div>
        <div>
          <dt>근무 기간 전체</dt>
          <dd>{result.spanDays}일</dd>
        </div>
      </dl>
      <p className="calc-formula">
        인정 일수 = 일한 날 × 7 ÷ 그 일의 풀타임 주 근무일. &quot;불인정&quot;과 입력 오류 기간은
        합계에서 뺐어요.
      </p>

      <section aria-labelledby="calc-routes-title">
        <h3 id="calc-routes-title">두 가지 옵션</h3>
        <div className="calc-routes">
          <RouteCard route={result.routes.direct} target={target} />
          <RouteCard route={result.routes.registration} target={target} />
        </div>
      </section>

      <section aria-labelledby="calc-periods-title">
        <h3 id="calc-periods-title">기간별 판정</h3>
        <ol className="calc-period-results">
          {result.periods.map((period) => {
            const draft = periods[period.index];
            const hasErrors = period.inputErrors.length > 0;
            return (
              <li
                key={period.index}
                className={`verdict-${period.verdict} status-${VERDICT_STATUS[hasErrors ? 'error' : period.verdict]}`}
              >
                <div className="calc-period-result-head">
                  <strong>
                    기간 {period.index + 1}
                    {draft &&
                      ` · ${draft.postcode || '우편번호 없음'} · ${industryById(draft.industry).label}`}
                  </strong>
                  <span className="calc-route-status">
                    <StatusIcon status={VERDICT_STATUS[hasErrors ? 'error' : period.verdict]} />
                    {hasErrors ? '입력 오류' : VERDICT_LABELS[period.verdict]}
                  </span>
                </div>
                {!hasErrors && (
                  <p className="calc-period-numbers">
                    달력 {period.calendarDays}일 · 일한 날 {formatDays(period.workedDays)}일 · 인정{' '}
                    {formatDays(period.recognisedDays)}일
                  </p>
                )}
                <ul className="calc-reasons">
                  {[...period.inputErrors, ...period.reasons].map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
                <SourceLinks ids={period.sourceIds} />
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="calc-assumptions-title">
        <h3 id="calc-assumptions-title">계산에 쓴 가정</h3>
        <ul className="calc-assumptions">
          {result.assumptions.map((assumption) => (
            <li key={assumption}>{assumption}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="calc-evidence-title">
        <h3 id="calc-evidence-title">신청할 때 챙길 증빙</h3>
        <EvidenceChecklist />
        <p className="calc-evidence-note">이민성이 고용주에게 근무 사실을 확인할 수 있어요.</p>
        <SourceLinks ids={[target === 'third' ? 'third-417' : 'second-417']} />
      </section>

      <p className="calc-disclaimer">참고용이에요. 승인을 보장하지 않아요.</p>
    </div>
  );
}
