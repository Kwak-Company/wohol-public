import './admin.css';
import '../gender.css';

export type DayCount = { date: string; count: number };
export type AdminStats = {
  generatedAt: string;
  today: string;
  users: {
    total: number;
    deleted: number;
    today: number;
    last7d: number;
    withGender: number;
    withNickname: number;
    byDay: DayCount[];
  };
  cases: {
    member: CaseBucket;
    txt: CaseBucket;
    memberByDay: DayCount[];
  };
  feedback: { total: number; last7d: number };
  recentUsers: { nickname: string | null; gender: 'male' | 'female' | null; createdAt: string }[];
  recentCases: {
    visaStage: number;
    status: 'approved' | 'pending';
    appliedOn: string;
    nickname: string | null;
    createdAt: string;
  }[];
  recentFeedback: { message: string; nickname: string | null; createdAt: string }[];
};
type CaseBucket = {
  total: number;
  approved: number;
  pending: number;
  today: number;
  last7d: number;
};

const STAGE = ['', '퍼스트', '세컨드', '서드'];
const STATUS = { approved: '승인', pending: '대기' } as const;
const GENDER = { male: '남', female: '여' } as const;

function stamp(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

function Kpi({
  label,
  value,
  note,
  accent,
}: {
  label: string;
  value: number;
  note?: string;
  accent?: boolean;
}) {
  return (
    <div className={`kpi${accent ? ' accent' : ''}`}>
      <span>{label}</span>
      <strong>{value.toLocaleString('ko-KR')}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

function Bars({ title, days, today }: { title: string; days: DayCount[]; today: string }) {
  const max = Math.max(1, ...days.map((day) => day.count));
  return (
    <div className="chart-card">
      <h3>{title}</h3>
      <div className="bars" role="img" aria-label={`${title} 최근 14일`}>
        {days.map((day) => (
          <div key={day.date} className={`bar${day.date === today ? ' today' : ''}`}>
            <b>{day.count || ''}</b>
            <i style={{ height: `${(day.count / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="bar-labels" aria-hidden="true">
        {days.map((day, index) => (
          <span key={day.date}>
            {(days.length - 1 - index) % 3 === 0 ? day.date.slice(5).replace('-', '/') : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard({
  stats,
  onRefresh,
  children,
}: {
  stats: AdminStats;
  onRefresh?: () => void;
  children?: React.ReactNode;
}) {
  const { users, cases, feedback } = stats;
  return (
    <main className="admin-main">
      <div className="admin-meta">
        <span>{stamp(stats.generatedAt)} 기준 · 한국 시간</span>
        {onRefresh && (
          <button type="button" onClick={onRefresh}>
            새로고침
          </button>
        )}
      </div>

      <section className="admin-section" aria-labelledby="admin-users">
        <h2 id="admin-users">회원가입</h2>
        <div className="kpi-grid">
          <Kpi label="전체 회원" value={users.total} note={`탈퇴 ${users.deleted}명 제외`} />
          <Kpi label="오늘 가입" value={users.today} accent />
          <Kpi label="최근 7일 가입" value={users.last7d} accent />
          <Kpi
            label="성별 입력"
            value={users.withGender}
            note={`전체의 ${users.total ? Math.round((users.withGender / users.total) * 100) : 0}%`}
          />
          <Kpi label="닉네임 설정" value={users.withNickname} />
        </div>
      </section>

      <section className="admin-section" aria-labelledby="admin-cases">
        <h2 id="admin-cases">사례 등록</h2>
        <div className="kpi-grid">
          <Kpi
            label="회원 등록 사례"
            value={cases.member.total}
            note={`승인 ${cases.member.approved} · 대기 ${cases.member.pending}`}
          />
          <Kpi label="오늘 등록" value={cases.member.today} accent />
          <Kpi label="최근 7일 등록" value={cases.member.last7d} accent />
          <Kpi
            label="TXT 주입 사례"
            value={cases.txt.total}
            note={`승인 ${cases.txt.approved} · 대기 ${cases.txt.pending}`}
          />
          <Kpi label="피드백" value={feedback.total} note={`최근 7일 ${feedback.last7d}건`} />
        </div>
      </section>

      <section className="admin-section" aria-labelledby="admin-trend">
        <h2 id="admin-trend">최근 14일 추이</h2>
        <div className="chart-grid">
          <Bars title="일별 회원가입" days={users.byDay} today={stats.today} />
          <Bars title="일별 회원 사례 등록" days={cases.memberByDay} today={stats.today} />
        </div>
      </section>

      <section className="admin-section" aria-labelledby="admin-recent">
        <h2 id="admin-recent">최근 활동</h2>
        <div className="list-grid">
          <div className="list-card">
            <h3>새 회원</h3>
            {stats.recentUsers.length ? (
              <ul>
                {stats.recentUsers.map((user, index) => (
                  <li key={`${user.createdAt}-${index}`}>
                    <span>
                      {user.nickname ?? '닉네임 없음'}{' '}
                      <span className={`gender-tag ${user.gender ?? 'unknown'}`}>
                        {user.gender ? GENDER[user.gender] : '미상'}
                      </span>
                    </span>
                    <time>{stamp(user.createdAt)}</time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="admin-empty">아직 없어요.</p>
            )}
          </div>
          <div className="list-card">
            <h3>새 사례 등록</h3>
            {stats.recentCases.length ? (
              <ul>
                {stats.recentCases.map((item, index) => (
                  <li key={`${item.createdAt}-${index}`}>
                    <span>
                      {item.nickname ?? '닉네임 없음'} · {STAGE[item.visaStage]} ·{' '}
                      {STATUS[item.status]} · {item.appliedOn.slice(5).replace('-', '/')} 신청
                    </span>
                    <time>{stamp(item.createdAt)}</time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="admin-empty">아직 없어요.</p>
            )}
          </div>
          <div className="list-card">
            <h3>최근 피드백</h3>
            {stats.recentFeedback.length ? (
              <ul>
                {stats.recentFeedback.map((item, index) => (
                  <li key={`${item.createdAt}-${index}`}>
                    <span>
                      <b>{item.nickname ?? '닉네임 없음'}</b> {item.message}
                    </span>
                    <time>{stamp(item.createdAt)}</time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="admin-empty">아직 없어요.</p>
            )}
          </div>
        </div>
      </section>
      {children}
    </main>
  );
}
