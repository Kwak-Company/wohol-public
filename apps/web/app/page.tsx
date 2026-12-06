import Link from 'next/link';
import { API_URLS, type SuccessResponse } from '@whol/contracts';
import SiteShell, { REGISTER_URL } from './site-shell';
import StatusTable from './status-table';
import GenderCounts, { type GenderCountsData } from './gender-counts';
import { briefingHeadlines, latestBriefing } from '../lib/briefings';
import BriefingTicker from './briefing/briefing-ticker';
import './home.css';

export const dynamic = 'force-dynamic';

type Group = {
  medicalWorkPlanned: boolean;
  latestApprovedAppliedOn: string | null;
  latestApprovedOn: string | null;
  averageApprovalDays: number | null;
  approvalSampleCount: number;
  approvedGender: GenderCountsData;
  pendingGender: GenderCountsData;
  todayApprovals: { appliedOn: string; count: number }[];
  days: {
    appliedOn: string;
    approvedCount: number;
    pendingCount: number;
    latestApprovedOn: string | null;
    approvedGender: GenderCountsData;
    pendingGender: GenderCountsData;
  }[];
};
type StatusData = { asOfDate: string; groups: Group[]; notice: string };

async function getStatus(stage: number): Promise<StatusData | null> {
  try {
    const origin = process.env.API_INTERNAL_ORIGIN || 'http://localhost:3001';
    const response = await fetch(`${origin}${API_URLS.status.root}?visaStage=${stage}`, {
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const result = (await response.json()) as SuccessResponse<StatusData>;
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function shortDate(date: string | null): string {
  if (!date) return '아직 없음';
  const [, month, day] = date.split('-').map(Number);
  return `${month}월 ${day}일`;
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string }>;
}) {
  const requested = Number((await searchParams).stage);
  const stage = [1, 2, 3].includes(requested) ? requested : 1;
  const data = await getStatus(stage);
  const groups = data?.groups ?? [];
  const medical = groups.find((group) => group.medicalWorkPlanned);
  const nonmedical = groups.find((group) => !group.medicalWorkPlanned);
  const todayCount = groups.reduce(
    (total, group) => total + group.todayApprovals.reduce((sum, item) => sum + item.count, 0),
    0,
  );
  const registerUrl = REGISTER_URL;
  // 브리핑 파일은 빌드에서 검증되고 standalone 출력에 함께 실린다(next.config.ts).
  const briefing = latestBriefing();
  // 비의료가 메인 케이스라 항상 비의료를 먼저 보여준다.
  const categories = [
    { medical: false, group: nonmedical },
    { medical: true, group: medical },
  ];
  return (
    <SiteShell>
      {briefing && <BriefingTicker week={briefing.week} headlines={briefingHeadlines(briefing)} />}
      <header className="hero">
        <div className="hero-copy">
          <span className="eyebrow">호주 워킹홀리데이 비자 현황</span>
          <h1>
            어디까지
            <br />
            승인됐을까?
          </h1>
          <div className="hero-actions">
            <a className="primary" href={registerUrl}>
              내 상태 등록하기 ↗
            </a>
            <a className="hero-link" href="#daily-status">
              신청일별 현황 보기 ↓
            </a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="passport">
            <span>
              WORKING
              <br />
              HOLIDAY
            </span>
            <b>•ᴗ•</b>
          </div>
          <div className="stamp">✈️</div>
          <div className="spark">✦</div>
        </div>
      </header>
      <main id="status" className="landing-main">
        <Link href="/second-visa-calculator" className="calc-banner">
          <span className="calc-banner-copy">
            <span className="section-eyebrow">세컨 · 써드 준비 중이라면</span>
            <strong>세컨·써드 비자 근무일 계산기</strong>
            <span>
              2월 28일까지 88일로 바로 신청할 수 있을까, 3월부터 120일을 채워야 할까? 근무 기간을
              넣으면 인정 일수와 남은 일수를 계산해요.
            </span>
          </span>
          <span className="calc-banner-cta">내 일수 계산하기 →</span>
        </Link>
        {data && (
          <section className="home-section" aria-labelledby="today-title">
            <div className="section-head">
              <div>
                <span className="section-eyebrow">TODAY</span>
                <h2 id="today-title">오늘 승인된 사례</h2>
              </div>
              <span className="updated">
                {shortDate(data.asOfDate)} 승인 · 신청일 기준 · <strong>총 {todayCount}건</strong>
              </span>
            </div>
            <div className="today-list">
              {categories.map(({ medical: isMedical, group }) => (
                <div
                  className={`today-item ${isMedical ? 'medical' : 'nonmedical'}`}
                  key={isMedical ? 'medical' : 'nonmedical'}
                >
                  <h3>
                    {isMedical ? '의료' : '비의료'} ·{' '}
                    {group?.todayApprovals.reduce((sum, item) => sum + item.count, 0) ?? 0}건
                  </h3>
                  {group?.todayApprovals.length ? (
                    <ul>
                      {group.todayApprovals.map((item) => (
                        <li key={item.appliedOn}>
                          <strong>{shortDate(item.appliedOn)} 신청</strong>{' '}
                          <span>{item.count}건</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>오늘 승인된 등록 사례가 없습니다.</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
        <div className="section-head">
          <div>
            <span className="section-eyebrow">LATEST</span>
            <h2>가장 늦은 신청일의 승인 사례</h2>
          </div>
          <span className="updated">
            {data ? `${shortDate(data.asOfDate)} 기준` : '현황 조회 중'}
          </span>
        </div>
        <nav className="stage-tabs" aria-label="비자 차수">
          {[1, 2, 3].map((number) => (
            <a
              key={number}
              href={`/?stage=${number}#status`}
              className={stage === number ? 'active' : ''}
              aria-current={stage === number ? 'page' : undefined}
            >
              {['퍼스트', '세컨드', '서드'][number - 1]}
            </a>
          ))}
        </nav>
        {data ? (
          <>
            <div className="metrics">
              {categories.map(({ medical: isMedical, group }) => (
                <div
                  className={`metric ${isMedical ? 'medical' : 'nonmedical'}`}
                  key={isMedical ? 'medical' : 'nonmedical'}
                >
                  <div className="metric-label">{isMedical ? '의료 분야 종사 예정' : '비의료'}</div>
                  <div className="metric-value">
                    {shortDate(group?.latestApprovedAppliedOn ?? null)}
                  </div>
                  <div className="metric-caption">
                    {group?.latestApprovedOn
                      ? `${shortDate(group.latestApprovedOn)} 승인`
                      : '아직 승인 사례 없음'}
                  </div>
                  <div className="metric-average">
                    평균 승인 기간 {group?.averageApprovalDays ?? '—'}일 · 표본{' '}
                    {group?.approvalSampleCount ?? 0}건
                  </div>
                  {group && (
                    <GenderCounts counts={group.approvedGender} className="metric-gender" />
                  )}
                </div>
              ))}
            </div>
            <div id="daily-status" className="section-head">
              <div>
                <span className="section-eyebrow">DAILY</span>
                <h2>신청일별 현황</h2>
              </div>
            </div>
            <div className="tables">
              {nonmedical && <StatusTable stage={stage} medical={false} days={nonmedical.days} />}
              {medical && <StatusTable stage={stage} medical days={medical.days} />}
            </div>
            <p className="foot">{data.notice}</p>
          </>
        ) : (
          <p className="load-error">현황을 불러올 수 없습니다. 잠시 후 다시 확인해 주세요.</p>
        )}
      </main>
    </SiteShell>
  );
}
