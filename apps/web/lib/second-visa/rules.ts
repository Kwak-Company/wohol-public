// 세컨 비자 근무일 계산기 규칙 데이터(PRD-second-visa-calculator 6.3, 6.5, 6.7, 6.8).
// 출처 대장: docs/sources/australia-whm-417.md. 규칙이 바뀌면 RULES_VERSION과 확인일을 함께 올린다.
//
// Next 빌드와 `node --test`(타입 제거 실행)가 함께 쓰므로 Next 전용 기능이나 경로 별칭(@/)을 쓰지 않는다.
import type { AreaTableId } from './postcodes.ts';

export const RULES_VERSION = '2026-12-06.1';
/** 계산기 전체의 마지막 확인일(F4 "이 계산기의 근거" 문장) */
export const RULES_CHECKED_ON = '2026-12-06';
/** 확인일이 이 일수를 넘으면 "최근 확인 전"으로 표시한다(docs/sources/README.md). */
export const STALE_AFTER_DAYS = 30;

export type SourceId = 'specified-work' | 'second-417' | 'third-417' | 'registration-process';

export interface RuleSource {
  id: SourceId;
  title: string;
  url: string;
  /** 페이지에 표시된 갱신일 */
  pageUpdated: string;
  /** 우리가 직접 열어 읽은 날짜 */
  checkedOn: string;
  /** 이 페이지에서 가져온 규칙 한 줄 요약 */
  summary: string;
}

export const SOURCES: Record<SourceId, RuleSource> = {
  'specified-work': {
    id: 'specified-work',
    title: 'Specified work for Working Holiday visa (subclass 417)',
    url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-417/specified-work',
    pageUpdated: '2026-11-04',
    checkedOn: '2026-12-06',
    summary: '인정 업종·지역과 우편번호 표, 풀타임 직원의 근무일 수만큼 일해야 한다는 일수 세는 법',
  },
  'second-417': {
    id: 'second-417',
    title: 'Second Working Holiday visa (subclass 417)',
    url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-417/second-working-holiday-417',
    pageUpdated: '2026-11-05',
    checkedOn: '2026-12-03',
    summary: '세컨 신청 때 낼 근무 증빙 목록(페이슬립, 은행 내역, 세금 신고서, 고용주 레퍼런스 등)',
  },
  'third-417': {
    id: 'third-417',
    title: 'Third Working Holiday visa (subclass 417)',
    url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-417/third-working-holiday-417',
    pageUpdated: '2026-11-05',
    checkedOn: '2026-12-03',
    summary: '써드 신청 때 낼 근무 증빙 목록(세컨과 같음)',
  },
  'registration-process': {
    id: 'registration-process',
    title: 'New registration and invitation process for second and third WHMs',
    url: 'https://immi.homeaffairs.gov.au/what-we-do/whm-program/latest-news/new-registration-and-invitation-process-for-second-and-third-whms',
    pageUpdated: '2026-11-27',
    checkedOn: '2026-12-05',
    summary:
      '2027-02-28까지 바로 신청하면 세컨 88일·써드 179일, 2027-03-01부터 등록·초청 후 신청하고 세컨 120일',
  },
};

export type Target = 'second' | 'third';
export type RouteId = 'direct' | 'registration';

export interface RouteRule {
  id: RouteId;
  label: string;
  /** 필요 일수(달력 일수) */
  requiredDays: Record<Target, number>;
  /**
   * "총 기간이 기준보다 짧으면 채울 수 없다"가 공식 문구로 확인됐는지.
   * false면 총 기간 미달을 "부족" 대신 "확인 필요"로 본다(PRD 6.8).
   */
  minSpanConfirmed: Record<Target, boolean>;
  sourceIds: SourceId[];
}

/** 경로 ① 마감: 2027-02-28 23:59 캔버라 시간까지 유효한 신청 접수 */
export const DIRECT_ROUTE_DEADLINE = {
  date: '2027-02-28',
  time: '23:59',
  timeZone: 'Australia/Canberra',
} as const;
/** 경로 ② 새 기준 시작일. 이날부터 경로 ①은 "마감됨" */
export const NEW_REQUIREMENT_START = '2027-03-01';

export const ROUTES: Record<RouteId, RouteRule> = {
  direct: {
    id: 'direct',
    label: '2027-02-28까지 바로 신청',
    requiredDays: { second: 88, third: 179 },
    minSpanConfirmed: { second: true, third: true },
    sourceIds: ['registration-process', 'specified-work'],
  },
  registration: {
    id: 'registration',
    label: '2027-03-01부터 등록·초청 후 신청',
    requiredDays: { second: 120, third: 179 },
    minSpanConfirmed: { second: false, third: true },
    sourceIds: ['registration-process', 'specified-work'],
  },
};

export interface KeyDate {
  id: string;
  date: string;
  label: string;
  sourceId: SourceId;
}

/** F6 주요 날짜. 3~6월 추첨 날짜가 발표되면 여기에 추가한다. */
export const KEY_DATES: KeyDate[] = [
  { id: 'new-system', date: '2026-11-28', label: '새 제도 시행', sourceId: 'registration-process' },
  {
    id: 'registration-open',
    date: '2026-12-01',
    label: '등록 시작',
    sourceId: 'registration-process',
  },
  { id: 'draw-jan', date: '2027-01-18', label: '첫 추첨', sourceId: 'registration-process' },
  { id: 'draw-feb', date: '2027-02-15', label: '2월 추첨', sourceId: 'registration-process' },
  {
    id: 'direct-deadline',
    date: '2027-02-28',
    label: '바로 신청 마감(23:59 캔버라 시간)',
    sourceId: 'registration-process',
  },
  {
    id: 'new-requirement',
    date: '2027-03-01',
    label: '새 기준 시작(세컨 120일)',
    sourceId: 'registration-process',
  },
  {
    id: 'registration-close',
    date: '2027-06-30',
    label: '등록 마감',
    sourceId: 'registration-process',
  },
];

/** 제도 변경 자세한 안내 가이드 글(apps/web/content/guides/second-third-whm-changes.md) */
export const POLICY_GUIDE_PATH = '/guides/second-third-whm-changes';

/** F6 제도 변경 핵심 3줄. 자세한 설명은 가이드 글이 맡는다(PRD 8절 결정 2). */
export const POLICY_SUMMARY: { id: string; text: string; sourceId: SourceId }[] = [
  {
    id: 'direct',
    text: '2027년 2월 28일까지는 세컨 88일(써드 179일)을 채우면 바로 신청할 수 있어요.',
    sourceId: 'registration-process',
  },
  {
    id: 'registration',
    text: '2027년 3월 1일부터는 등록 → 추첨 → 초청 → 신청 순서이고, 세컨은 120일로 늘어나요(써드 179일 그대로).',
    sourceId: 'registration-process',
  },
  {
    id: 'carry-over',
    text: '3월 전에 한 근무도 그대로 인정돼요. 88일을 채웠다면 32일만 더 하면 120일이에요.',
    sourceId: 'registration-process',
  },
];

/** 신청할 때 챙길 증빙(Second/Third 417 "Evidence of specified work") */
export const EVIDENCE_CHECKLIST: { id: string; label: string; sourceIds: SourceId[] }[] = [
  { id: 'payslips', label: '페이슬립(급여 명세서)', sourceIds: ['second-417', 'third-417'] },
  {
    id: 'bank',
    label: '급여가 들어온 호주 은행 계좌 내역',
    sourceIds: ['second-417', 'third-417'],
  },
  {
    id: 'piece-rate',
    label: '피스레이트로 일했다면 피스레이트 계약서',
    sourceIds: ['second-417', 'third-417'],
  },
  {
    id: 'payment-summary',
    label: '급여 명세 요약(Payment summary)',
    sourceIds: ['second-417', 'third-417'],
  },
  { id: 'tax-return', label: '세금 신고서(Tax return)', sourceIds: ['second-417', 'third-417'] },
  {
    id: 'reference',
    label: '고용주 레퍼런스(근무 기간·업무를 적은 확인서)',
    sourceIds: ['second-417', 'third-417'],
  },
  {
    id: 'deduction',
    label: '급여에서 공제한 항목이 있다면 공제 동의서',
    sourceIds: ['second-417', 'third-417'],
  },
];

export type IndustryId =
  | 'plant'
  | 'animal'
  | 'fishing'
  | 'forestry'
  | 'mining'
  | 'construction'
  | 'hospitality'
  | 'support'
  | 'disaster'
  | 'unknown';

export interface IndustryRule {
  id: IndustryId;
  /** PRD 6.3 번호 */
  order: number;
  label: string;
  /** 대조할 지역 표. 비어 있으면 표로 판정하지 않고 항상 "확인 필요" */
  tables: AreaTableId[];
  /** 표로 판정하지 않는 업종의 "확인 필요" 이유 */
  alwaysCheckReason?: string;
  /** 선택지 옆 안내 */
  hint?: string;
  /** 관광·숙박 표(Table 1~3)는 2021-06-22 이후 일한 것만 인정 */
  workFrom?: string;
  sourceIds: SourceId[];
}

export const INDUSTRIES: IndustryRule[] = [
  {
    id: 'plant',
    order: 1,
    label: '농장(과일·채소 따기, 포장)',
    tables: ['regional-4'],
    hint: '와인·햄 만드는 공장 일(2차 가공)은 인정 안 돼요',
    sourceIds: ['specified-work'],
  },
  {
    id: 'animal',
    order: 2,
    label: '축산·낙농(소 키우기, 우유 짜기, 털 깎기)',
    tables: ['regional-4'],
    sourceIds: ['specified-work'],
  },
  {
    id: 'fishing',
    order: 3,
    label: '어업·진주',
    tables: ['regional-4'],
    sourceIds: ['specified-work'],
  },
  {
    id: 'forestry',
    order: 4,
    label: '나무 심기·벌목',
    tables: ['regional-4'],
    sourceIds: ['specified-work'],
  },
  { id: 'mining', order: 5, label: '광업', tables: ['regional-4'], sourceIds: ['specified-work'] },
  {
    id: 'construction',
    order: 6,
    label: '건설',
    tables: ['regional-4'],
    sourceIds: ['specified-work'],
  },
  {
    id: 'hospitality',
    order: 7,
    label: '호텔·식당·카페(관광·숙박)',
    tables: ['northern-3', 'remote-1', 'remote-2'],
    workFrom: '2021-06-22',
    sourceIds: ['specified-work'],
  },
  {
    id: 'support',
    order: 8,
    label: '청소·사무 같은 지원 일',
    tables: [],
    alwaysCheckReason:
      '업종 지원 업무는 한시적으로 인정되고, 그 업종이 지원 대상인지 계산기로 판단할 수 없어요.',
    sourceIds: ['specified-work'],
  },
  {
    id: 'disaster',
    order: 9,
    label: '산불·홍수 복구',
    tables: [],
    alwaysCheckReason:
      '산불·재난 지역 표는 자주 바뀌어 계산기에 넣지 않았어요. 공식 페이지의 산불·재난 지역 표에서 우편번호를 확인하세요.',
    sourceIds: ['specified-work'],
  },
  {
    id: 'unknown',
    order: 10,
    label: '잘 모르겠어요 / 기타',
    tables: [],
    alwaysCheckReason:
      '업종을 알 수 없어 인정 여부를 판단할 수 없어요. 공식 안내의 업종 설명과 비교해 보세요.',
    sourceIds: ['specified-work'],
  },
];

export function industryById(id: IndustryId): IndustryRule {
  const rule = INDUSTRIES.find((industry) => industry.id === id);
  if (!rule) throw new Error(`알 수 없는 업종: ${id}`);
  return rule;
}

export type PayMethod = 'payslip' | 'abn' | 'cash';

export const PAY_METHODS: Record<
  PayMethod,
  { label: string; checkReason?: string; sourceIds: SourceId[] }
> = {
  payslip: { label: '페이슬립', sourceIds: ['second-417', 'third-417'] },
  abn: {
    label: 'ABN 인보이스',
    checkReason:
      '공식 증빙 목록에 ABN 인보이스는 따로 없어요. 은행 입금 내역, 세금 신고서로 증빙할 수 있는지 확인하세요.',
    sourceIds: ['second-417', 'third-417'],
  },
  cash: {
    label: '현금',
    checkReason:
      '현금으로 받으면 증빙이 어려울 수 있어요. 은행 입금 내역, 세금 신고서로 증빙할 수 있는지 확인하세요.',
    sourceIds: ['second-417', 'third-417'],
  },
};

/** 앞으로의 근무를 예상할 때 쓰는 가정(F3): 오늘 다음 날부터 주 5일 풀타임 */
export const PROJECTION_DAYS_PER_WEEK = 5;
/** 풀타임 주 근무일 기본값 */
export const DEFAULT_FULL_TIME_DAYS_PER_WEEK = 5;
/**
 * 목표 근처 "확인 필요" 폭(PRD 6.8). 공식 반올림 기준이 없어서
 * 주 5일 기준 일한 날 1일(= 달력 7/5일) 안으로 모자라면 "확인 필요"로 본다.
 */
export const ROUNDING_MARGIN_WORKED_DAYS = 1;
