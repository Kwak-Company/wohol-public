'use client';

import { useState } from 'react';
import { API_URLS, type SuccessResponse } from '@whol/contracts';
import GenderCounts, { GENDER_LABEL, type GenderCountsData } from './gender-counts';

type Day = {
  appliedOn: string;
  approvedCount: number;
  pendingCount: number;
  latestApprovedOn: string | null;
  approvedGender: GenderCountsData;
  pendingGender: GenderCountsData;
};
type PublicCase = {
  id: string;
  status: 'approved' | 'pending';
  gender: 'male' | 'female' | null;
  appliedOn: string;
  approvedOn: string | null;
  lastPendingConfirmedOn: string | null;
};
type CasesPage = { cases: PublicCase[]; nextCursor: string | null };
/** applied: 신청일 늦은 순(기본), approved: 신청일 묶음의 가장 최근 승인일 순 */
type StatusSort = 'applied' | 'approved';
const SORT_OPTIONS: [StatusSort, string][] = [
  ['applied', '신청일 늦은 순'],
  ['approved', '최근 승인 순'],
];

const PAGE_SIZE = 6;

type MonthGroup = { key: string; label: string; days: Day[]; total: number };

/**
 * 날짜 순서를 유지한 채 월(YYYY-MM)별로 묶는다.
 * 여러 해에 걸치거나 `withYear`이면 라벨에 연도를 붙인다.
 */
function groupByMonth(
  days: Day[],
  dateOf: (day: Day) => string | null,
  countOf: (day: Day) => number,
  suffix: string,
  withYear = false,
): MonthGroup[] {
  const groups: MonthGroup[] = [];
  for (const day of days) {
    const key = dateOf(day)?.slice(0, 7) ?? 'unknown';
    let group = groups.find((item) => item.key === key);
    if (!group) {
      group = { key, label: '', days: [], total: 0 };
      groups.push(group);
    }
    group.days.push(day);
    group.total += countOf(day);
  }
  const years = new Set(groups.map((group) => group.key.slice(0, 4)));
  for (const group of groups) {
    if (group.key === 'unknown') {
      group.label = `날짜 미상`;
      continue;
    }
    const [year, month] = group.key.split('-').map(Number);
    group.label = `${withYear || years.size > 1 ? `${year}년 ` : ''}${month}월 ${suffix}`;
  }
  return groups;
}

function shortDate(date: string | null): string {
  if (!date) return '—';
  const [, month, day] = date.split('-').map(Number);
  return `${month}월 ${day}일`;
}

export default function StatusTable({
  stage,
  medical,
  days,
}: {
  stage: number;
  medical: boolean;
  days: Day[];
}) {
  const [sort, setSort] = useState<StatusSort>('applied');
  const [pages, setPages] = useState<Record<string, CasesPage>>({});
  const [loading, setLoading] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  // 월 묶음 안에서 보여줄 신청일 수. 키는 `영역:정렬:월`이다.
  const [visible, setVisible] = useState<Record<string, number>>({});
  // 승인 소식에서 보고 있는 달. 0이 가장 최근 달이다.
  const [approvedMonth, setApprovedMonth] = useState(0);

  async function load(appliedOn: string, cursor?: string) {
    if (loading) return;
    setLoading(appliedOn);
    try {
      const query = new URLSearchParams({
        visaStage: String(stage),
        medicalWorkPlanned: String(medical),
        appliedOn,
      });
      if (cursor) query.set('cursor', cursor);
      const response = await fetch(`${API_URLS.status.cases}?${query}`);
      if (!response.ok) throw new Error('request failed');
      const result = (await response.json()) as SuccessResponse<CasesPage>;
      if (!result.success) throw new Error('request failed');
      setPages((current) => ({
        ...current,
        [appliedOn]: {
          cases: [...(cursor ? (current[appliedOn]?.cases ?? []) : []), ...result.data.cases],
          nextCursor: result.data.nextCursor,
        },
      }));
      setErrors((current) => ({ ...current, [appliedOn]: false }));
    } catch {
      setErrors((current) => ({ ...current, [appliedOn]: true }));
    } finally {
      setLoading(null);
    }
  }

  function renderCaseList(appliedOn: string) {
    return (
      <div className="case-list">
        {pages[appliedOn]?.cases.map((item) => (
          <div key={item.id} className="case">
            <span className={`gender-tag ${item.gender ?? 'unknown'}`}>
              {GENDER_LABEL[item.gender ?? 'unknown']}
            </span>
            {shortDate(item.appliedOn)} 신청 →{' '}
            {item.status === 'approved'
              ? `${shortDate(item.approvedOn)} 승인`
              : `${shortDate(item.lastPendingConfirmedOn)} 대기 확인`}
          </div>
        ))}
        {loading === appliedOn && <p>사례를 불러오는 중입니다.</p>}
        {errors[appliedOn] && (
          <button type="button" onClick={() => void load(appliedOn)}>
            불러오지 못했습니다. 다시 시도
          </button>
        )}
        {pages[appliedOn]?.nextCursor && (
          <button
            type="button"
            onClick={() => void load(appliedOn, pages[appliedOn].nextCursor ?? undefined)}
          >
            더 보기
          </button>
        )}
      </div>
    );
  }

  function onToggle(appliedOn: string) {
    return (event: React.SyntheticEvent<HTMLDetailsElement>) => {
      if (event.currentTarget.open && !pages[appliedOn]) void load(appliedOn);
    };
  }

  // API는 신청일 내림차순으로 준다. 승인일 순은 같은 승인일이면 신청일이 늦은 묶음을 먼저 둔다.
  const approvedDays = days.filter((day) => day.approvedCount > 0);
  if (sort === 'approved') {
    approvedDays.sort(
      (a, b) =>
        (b.latestApprovedOn ?? '').localeCompare(a.latestApprovedOn ?? '') ||
        b.appliedOn.localeCompare(a.appliedOn),
    );
  }
  const pendingDays = days.filter((day) => day.pendingCount > 0);
  const approvedMonths = groupByMonth(
    approvedDays,
    (day) => (sort === 'approved' ? day.latestApprovedOn : day.appliedOn),
    (day) => day.approvedCount,
    sort === 'approved' ? '승인' : '신청',
    true,
  );
  const monthIndex = Math.min(approvedMonth, Math.max(approvedMonths.length - 1, 0));
  const currentMonth = approvedMonths[monthIndex];
  const pendingMonths = groupByMonth(
    pendingDays,
    (day) => day.appliedOn,
    (day) => day.pendingCount,
    '신청',
  );

  function monthKey(group: MonthGroup, section: 'approved' | 'pending') {
    return `${section}:${section === 'approved' ? sort : 'applied'}:${group.key}`;
  }

  /** 한 달의 신청일 목록. 많으면 그 달 안에서 더 보기로 이어서 보여준다. */
  function renderMonthBody(
    group: MonthGroup,
    section: 'approved' | 'pending',
    renderDays: (days: Day[]) => React.ReactNode,
  ) {
    const visibleKey = monthKey(group, section);
    const shown = visible[visibleKey] ?? PAGE_SIZE;
    const rest = group.days.length - shown;
    return (
      <div className="month-body">
        {renderDays(group.days.slice(0, shown))}
        {rest > 0 && (
          <button
            type="button"
            className="more-button"
            onClick={() =>
              setVisible((current) => ({ ...current, [visibleKey]: shown + PAGE_SIZE }))
            }
          >
            {group.label} 더 보기 ({rest}일)
          </button>
        )}
      </div>
    );
  }

  /** 대기중: 월별로 접어 두고 가장 최근 달만 펼친다. */
  function renderMonth(
    group: MonthGroup,
    index: number,
    renderDays: (days: Day[]) => React.ReactNode,
  ) {
    return (
      <details key={monthKey(group, 'pending')} className="month-group pending" open={index === 0}>
        <summary className="month-summary">
          <span className="month-chevron" aria-hidden="true" />
          <span className="month-label">{group.label}</span>
          <span className="month-meta">
            {group.days.length}일 · {group.total}건
          </span>
        </summary>
        {renderMonthBody(group, 'pending', renderDays)}
      </details>
    );
  }

  return (
    <section className={`table-card ${medical ? 'medical' : 'nonmedical'}`}>
      <div className="table-top">
        <h3>{medical ? '의료' : '비의료'}</h3>
        <span className="pill">{medical ? '의료 분야 종사 예정' : '그 외 직군'}</span>
      </div>
      <div
        className="sort-tabs"
        role="group"
        aria-label={`${medical ? '의료' : '비의료'} 정렬 기준`}
      >
        {SORT_OPTIONS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={sort === value ? 'active' : ''}
            aria-pressed={sort === value}
            onClick={() => {
              setSort(value);
              setApprovedMonth(0);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="status-section">
        <div className="status-section-head">
          <span>승인 소식</span>
          <span className="count-badge approved-badge">{approvedDays.length}건</span>
        </div>
        {approvedDays.length ? (
          <>
            <div className="month-stepper" role="group" aria-label="승인 소식 월 선택">
              <button
                type="button"
                className="month-step"
                aria-label="이전 달"
                disabled={monthIndex >= approvedMonths.length - 1}
                onClick={() =>
                  setApprovedMonth((month) => Math.min(month + 1, approvedMonths.length - 1))
                }
              >
                <span className="month-step-icon prev" aria-hidden="true" />
              </button>
              <div className="month-stepper-label" aria-live="polite">
                <strong>{currentMonth.label}</strong>
                <span>
                  {currentMonth.days.length}일 · {currentMonth.total}건
                </span>
              </div>
              <button
                type="button"
                className="month-step"
                aria-label="다음 달"
                disabled={monthIndex === 0}
                onClick={() => setApprovedMonth((month) => Math.max(month - 1, 0))}
              >
                <span className="month-step-icon next" aria-hidden="true" />
              </button>
            </div>
            <div key={monthKey(currentMonth, 'approved')}>
              {renderMonthBody(currentMonth, 'approved', (monthDays) =>
                monthDays.map((day) => (
                  <details
                    key={day.appliedOn}
                    className="news-card"
                    onToggle={onToggle(day.appliedOn)}
                  >
                    <summary className="news-summary">
                      <span className="news-dot" aria-hidden="true" />
                      <span className="news-date">
                        {sort === 'approved'
                          ? `${shortDate(day.latestApprovedOn)} 승인`
                          : `${shortDate(day.appliedOn)} 신청`}
                      </span>
                      <span className="news-count approved">{day.approvedCount}건</span>
                      <span className="news-latest">
                        {sort === 'approved'
                          ? `${shortDate(day.appliedOn)} 신청`
                          : `${shortDate(day.latestApprovedOn)} 승인`}
                      </span>
                      <GenderCounts counts={day.approvedGender} className="news-gender" />
                    </summary>
                    {renderCaseList(day.appliedOn)}
                  </details>
                )),
              )}
            </div>
          </>
        ) : (
          <p className="empty-row">승인된 사례가 아직 없습니다.</p>
        )}
      </div>

      <div className="status-divider" />

      <div className="status-section">
        <div className="status-section-head">
          <span>대기중</span>
          <span className="count-badge pending-badge">{pendingDays.length}건</span>
        </div>
        {pendingDays.length ? (
          <>
            {pendingMonths.map((group, index) =>
              renderMonth(group, index, (monthDays) => (
                <div className="pending-chips">
                  {monthDays.map((day) => (
                    <details
                      key={day.appliedOn}
                      className="pending-chip-wrap"
                      onToggle={onToggle(day.appliedOn)}
                    >
                      <summary
                        className="pending-chip"
                        title={`남 ${day.pendingGender.male} · 여 ${day.pendingGender.female} · 미상 ${day.pendingGender.unknown}`}
                      >
                        {shortDate(day.appliedOn)} · {day.pendingCount}건
                      </summary>
                      {renderCaseList(day.appliedOn)}
                    </details>
                  ))}
                </div>
              )),
            )}
          </>
        ) : (
          <p className="empty-row">대기중인 사례가 없습니다.</p>
        )}
      </div>
    </section>
  );
}
