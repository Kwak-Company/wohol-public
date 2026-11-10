export const API_PREFIX = 'api/v1' as const;
export const API_BASE_PATH = `/${API_PREFIX}` as const;

/** Relative paths for NestJS decorators. */
export const API_PATHS = {
  health: { root: 'health', check: '' },
  auth: {
    root: 'auth',
    kakaoStart: 'kakao/start',
    kakaoCallback: 'kakao/callback',
    csrf: 'csrf',
    refresh: 'refresh',
    logout: 'logout',
  },
  users: { root: 'users', me: 'me', nicknameAvailability: 'nickname-availability' },
  cases: { root: 'cases', mine: 'mine', byId: ':id' },
  status: { root: 'status', cases: 'cases' },
  feedback: { root: 'feedback' },
  guides: {
    root: 'guides',
    views: 'views',
    viewsBySlug: ':slug/views',
    comments: ':slug/comments',
    commentById: ':slug/comments/:id',
  },
  secondVisaCalculator: { root: 'second-visa-calculator', record: 'record' },
  admin: {
    root: 'admin',
    stats: 'stats',
    imports: 'imports',
    preview: 'preview',
    confirm: 'confirm',
    cases: 'cases',
    guideComments: 'guide-comments',
    guideCommentHidden: 'guide-comments/:id/hidden',
  },
} as const;

/** Browser and server URLs on the same origin. */
export const API_URLS = {
  health: `${API_BASE_PATH}/${API_PATHS.health.root}`,
  auth: {
    kakaoStart: `${API_BASE_PATH}/${API_PATHS.auth.root}/${API_PATHS.auth.kakaoStart}`,
    kakaoCallback: `${API_BASE_PATH}/${API_PATHS.auth.root}/${API_PATHS.auth.kakaoCallback}`,
    csrf: `${API_BASE_PATH}/${API_PATHS.auth.root}/${API_PATHS.auth.csrf}`,
    refresh: `${API_BASE_PATH}/${API_PATHS.auth.root}/${API_PATHS.auth.refresh}`,
    logout: `${API_BASE_PATH}/${API_PATHS.auth.root}/${API_PATHS.auth.logout}`,
  },
  users: {
    me: `${API_BASE_PATH}/${API_PATHS.users.root}/${API_PATHS.users.me}`,
    nicknameAvailability: `${API_BASE_PATH}/${API_PATHS.users.root}/${API_PATHS.users.nicknameAvailability}`,
  },
  cases: {
    root: `${API_BASE_PATH}/${API_PATHS.cases.root}`,
    mine: `${API_BASE_PATH}/${API_PATHS.cases.root}/${API_PATHS.cases.mine}`,
    byId: (id: string) => `${API_BASE_PATH}/${API_PATHS.cases.root}/${encodeURIComponent(id)}`,
  },
  status: {
    root: `${API_BASE_PATH}/${API_PATHS.status.root}`,
    cases: `${API_BASE_PATH}/${API_PATHS.status.root}/${API_PATHS.status.cases}`,
  },
  feedback: { root: `${API_BASE_PATH}/${API_PATHS.feedback.root}` },
  guides: {
    views: (slugs: readonly string[]) =>
      `${API_BASE_PATH}/${API_PATHS.guides.root}/${API_PATHS.guides.views}?slugs=${slugs.map(encodeURIComponent).join(',')}`,
    viewsBySlug: (slug: string) =>
      `${API_BASE_PATH}/${API_PATHS.guides.root}/${encodeURIComponent(slug)}/views`,
    comments: (slug: string) =>
      `${API_BASE_PATH}/${API_PATHS.guides.root}/${encodeURIComponent(slug)}/comments`,
    commentById: (slug: string, id: string) =>
      `${API_BASE_PATH}/${API_PATHS.guides.root}/${encodeURIComponent(slug)}/comments/${encodeURIComponent(id)}`,
  },
  secondVisaCalculator: {
    record: `${API_BASE_PATH}/${API_PATHS.secondVisaCalculator.root}/${API_PATHS.secondVisaCalculator.record}`,
  },
  admin: {
    stats: `${API_BASE_PATH}/${API_PATHS.admin.root}/${API_PATHS.admin.stats}`,
    importPreview: `${API_BASE_PATH}/${API_PATHS.admin.root}/${API_PATHS.admin.imports}/${API_PATHS.admin.preview}`,
    importConfirm: `${API_BASE_PATH}/${API_PATHS.admin.root}/${API_PATHS.admin.imports}/${API_PATHS.admin.confirm}`,
    importCases: `${API_BASE_PATH}/${API_PATHS.admin.root}/${API_PATHS.admin.imports}/${API_PATHS.admin.cases}`,
    guideComments: `${API_BASE_PATH}/${API_PATHS.admin.root}/${API_PATHS.admin.guideComments}`,
    guideCommentHidden: (id: string) =>
      `${API_BASE_PATH}/${API_PATHS.admin.root}/${API_PATHS.admin.guideComments}/${encodeURIComponent(id)}/hidden`,
  },
} as const;

export const API_COOKIE_PATHS = {
  access: '/api',
  refresh: `${API_BASE_PATH}/${API_PATHS.auth.root}`,
  kakaoFlow: `${API_BASE_PATH}/${API_PATHS.auth.root}/kakao`,
} as const;

/** Case status shared by API and web. */
export const CASE_STATUS = { PENDING: 'pending', APPROVED: 'approved' } as const;
export type CaseStatus = (typeof CASE_STATUS)[keyof typeof CASE_STATUS];

/** 가이드 조회수·댓글(ADR-015). */
export const GUIDE_COMMENT_MAX_LENGTH = 1000;
export type GuideViewCounts = { counts: Record<string, number> };
export type GuideCommentState = 'visible' | 'hidden' | 'withdrawn';
export type GuideComment = {
  id: string;
  /** visible일 때만 값이 있다. */
  body: string | null;
  nickname: string | null;
  state: GuideCommentState;
  mine: boolean;
  createdAt: string;
};
export type GuideComments = { comments: GuideComment[]; total: number };
export type AdminGuideComment = {
  id: string;
  guideSlug: string;
  body: string;
  nickname: string | null;
  hidden: boolean;
  createdAt: string;
};

/**
 * 세컨 비자 근무일 계산기 회원 기록(PRD-second-visa-calculator F5).
 * 웹 localStorage 형식(apps/web/lib/second-visa/storage.ts)과 같은 입력값을 서버에 둔다. 계산 결과는 저장하지 않는다.
 * 업종·급여 방식 목록은 웹 규칙 데이터(apps/web/lib/second-visa/rules.ts)와 같아야 한다.
 */
export const CALCULATOR_RECORD_FORMAT_VERSION = 1;
export const CALCULATOR_MAX_PERIODS = 30;
/** 일한 날 수·무급 휴무일 수 상한(입력칸이 4자리까지 받는다) */
export const CALCULATOR_MAX_DAY_COUNT = 9999;
/** PUT 본문 JSON 직렬화 길이 상한(문자 수) */
export const CALCULATOR_MAX_BODY_LENGTH = 16_384;
export const CALCULATOR_TARGETS = ['second', 'third'] as const;
export const CALCULATOR_INDUSTRY_IDS = [
  'plant',
  'animal',
  'fishing',
  'forestry',
  'mining',
  'construction',
  'hospitality',
  'support',
  'disaster',
  'unknown',
] as const;
export const CALCULATOR_DAYS_MODES = ['fullTime', 'manual'] as const;
export const CALCULATOR_PAY_METHODS = ['payslip', 'abn', 'cash'] as const;
export type CalculatorTarget = (typeof CALCULATOR_TARGETS)[number];
export type CalculatorIndustryId = (typeof CALCULATOR_INDUSTRY_IDS)[number];
export type CalculatorDaysMode = (typeof CALCULATOR_DAYS_MODES)[number];
export type CalculatorPayMethod = (typeof CALCULATOR_PAY_METHODS)[number];
/** 입력 중인 근무 기간. 아직 채우지 않은 칸은 null, 우편번호는 '' 또는 4자리 숫자다. */
export type CalculatorPeriodInput = {
  postcode: string;
  industry: CalculatorIndustryId;
  startDate: string | null;
  endDate: string | null;
  daysMode: CalculatorDaysMode;
  unpaidDaysOff: number | null;
  daysWorked: number | null;
  fullTimeDaysPerWeek: number;
  payMethod: CalculatorPayMethod;
};
export type CalculatorRecordInput = {
  target: CalculatorTarget;
  visaExpiry: string | null;
  periods: CalculatorPeriodInput[];
};
/** PUT 본문. version null은 새로 만들기, 숫자는 그 버전 기록 덮어쓰기다. */
export type CalculatorRecordWrite = {
  formatVersion: typeof CALCULATOR_RECORD_FORMAT_VERSION;
  input: CalculatorRecordInput;
  version: number | null;
};
export type CalculatorRecord = {
  formatVersion: number;
  input: CalculatorRecordInput;
  version: number;
  createdAt: string;
  updatedAt: string;
};
export type CalculatorRecordResponse = { record: CalculatorRecord | null };

export type SuccessResponse<T> = { success: true; data: T };
export type ErrorResponse = {
  success: false;
  error: { code: string; message: string; details?: unknown };
  requestId: string;
};
export type ApiResponse<T> = SuccessResponse<T> | ErrorResponse;
