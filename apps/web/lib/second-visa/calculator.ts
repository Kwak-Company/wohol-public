// 세컨 비자 근무일 계산 엔진(PRD-second-visa-calculator F1~F3, 6.7, 6.8).
// 화면과 분리한 순수 함수다. "오늘"은 인수로 받는다.
//
// Next 빌드와 `node --test`(타입 제거 실행)가 함께 쓰므로 Next 전용 기능이나 경로 별칭(@/)을 쓰지 않는다.
import { AREA_TABLES, isPostcode, matchTable, type TableMatch } from './postcodes.ts';
import {
  DIRECT_ROUTE_DEADLINE,
  NEW_REQUIREMENT_START,
  PAY_METHODS,
  PROJECTION_DAYS_PER_WEEK,
  ROUNDING_MARGIN_WORKED_DAYS,
  ROUTES,
  industryById,
  type IndustryId,
  type PayMethod,
  type RouteId,
  type SourceId,
  type Target,
} from './rules.ts';

export type DaysMode = 'fullTime' | 'manual';

export interface WorkPeriodInput {
  /** 근무지 우편번호(4자리) */
  postcode: string;
  industry: IndustryId;
  /** YYYY-MM-DD, 양 끝 포함 */
  startDate: string;
  endDate: string;
  /** 'fullTime': 기간 내내 풀타임(무급 휴무일만 입력), 'manual': 일한 날 수를 직접 입력 */
  daysMode: DaysMode;
  /** daysMode가 'fullTime'일 때 무급으로 쉰 날 수 */
  unpaidDaysOff?: number;
  /** daysMode가 'manual'일 때 실제로 일한 날 수 */
  daysWorked?: number;
  /** 그 일의 풀타임 주 근무일 수(1~7, 기본 5) */
  fullTimeDaysPerWeek: number;
  payMethod: PayMethod;
}

export interface CalculatorInput {
  target: Target;
  /** 현재 비자 만료일(YYYY-MM-DD). 모르면 null */
  visaExpiry: string | null;
  periods: WorkPeriodInput[];
}

export interface CalculatorOptions {
  /** 캔버라 기준 오늘 날짜(YYYY-MM-DD). 화면은 canberraToday()로 구한다. */
  today: string;
}

export type PeriodVerdict = 'recognised' | 'check' | 'not_recognised';

export interface PeriodResult {
  index: number;
  verdict: PeriodVerdict;
  /** 판정 이유(여러 개일 수 있다) */
  reasons: string[];
  sourceIds: SourceId[];
  /** 기간의 달력 일수(양 끝 포함). 입력 오류면 0 */
  calendarDays: number;
  /** 일한 날 수 */
  workedDays: number;
  /** 인정 일수(달력 일수 환산) = 일한 날 × 7 ÷ 풀타임 주 근무일 */
  recognisedDays: number;
  /** 일치한 지역 표 */
  tableMatches: TableMatch[];
  /** 입력 오류. 있으면 이 기간은 합계에서 뺀다 */
  inputErrors: string[];
}

export type RouteStatus = 'met' | 'short' | 'check' | 'closed';
export type OverallStatus = 'met' | 'short' | 'check';

export interface RouteResult {
  id: RouteId;
  label: string;
  status: RouteStatus;
  reasons: string[];
  /** 필요 일수(달력 일수) */
  requiredDays: number;
  /** 주 5일 풀타임 기준 일한 날 목표(올림) */
  workedDaysTarget: number;
  /** 남은 일수(달력 일수, 올림). 충족·마감이면 0 */
  remainingDays: number;
  /** 주 5일 가정 예상 날짜. 이미 충족했거나 마감이면 null */
  projectedDate: string | null;
  /** 경로 ①은 2027-02-28, 경로 ②는 비자 만료일 */
  deadline: string | null;
  /** 예상 날짜(또는 이미 충족)가 마감 전인지. 마감을 모르면 null */
  beforeDeadline: boolean | null;
  sourceIds: SourceId[];
}

export interface CalculatorResult {
  periods: PeriodResult[];
  /** 합계에 들어간 기간(인정 + 확인 필요)의 일한 날 합계 */
  totalWorkedDays: number;
  /** 인정 + 확인 필요 기간의 인정 일수 합계 */
  totalRecognisedDays: number;
  /** "인정" 판정 기간만의 인정 일수 합계 */
  confirmedRecognisedDays: number;
  /** 첫 근무 시작일 ~ 마지막 근무 종료일의 달력 일수 */
  spanDays: number;
  /** 날짜가 겹치는 기간 번호 쌍 */
  overlaps: [number, number][];
  routes: Record<RouteId, RouteResult>;
  /** 전체 결과가 기준으로 삼은 경로(경로 ①이 마감되면 경로 ②) */
  primaryRoute: RouteId;
  overall: OverallStatus;
  overallReasons: string[];
  /** 계산에 쓴 가정 */
  assumptions: string[];
  /** 입력 오류가 있으면 true. 화면은 결과 대신 오류를 보여준다 */
  hasInputErrors: boolean;
}

// ---------------------------------------------------------------- 날짜

const DAY_MS = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD를 UTC 자정의 일 번호로 바꾼다. 형식이 틀리거나 없는 날짜면 null */
export function toDayNumber(date: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const ms = Date.UTC(year, month - 1, day);
  const back = new Date(ms);
  if (
    back.getUTCFullYear() !== year ||
    back.getUTCMonth() !== month - 1 ||
    back.getUTCDate() !== day
  )
    return null;
  return ms / DAY_MS;
}

export function fromDayNumber(dayNumber: number): string {
  return new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const n = toDayNumber(date);
  if (n === null) throw new Error(`날짜 형식이 아니다: ${date}`);
  return fromDayNumber(n + days);
}

/** 양 끝을 포함한 달력 일수 */
export function calendarDaysBetween(startDate: string, endDate: string): number {
  const start = toDayNumber(startDate);
  const end = toDayNumber(endDate);
  if (start === null || end === null) throw new Error('날짜 형식이 아니다');
  return end - start + 1;
}

/** 캔버라(호주 동부) 기준 오늘 날짜. 화면에서 calculate()의 today로 넘긴다. */
export function canberraToday(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DIRECT_ROUTE_DEADLINE.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

// ---------------------------------------------------------------- 일수

/** 인정 일수(달력 일수 환산) = 일한 날 × 7 ÷ 풀타임 주 근무일(PRD F1) */
export function recognisedFromWorked(workedDays: number, fullTimeDaysPerWeek: number): number {
  return (workedDays * 7) / fullTimeDaysPerWeek;
}

/** 필요 일수를 풀타임 주 근무일 기준 일한 날 목표로 바꾼다(올림, PRD 6.8) */
export function workedDaysTarget(
  requiredDays: number,
  fullTimeDaysPerWeek = PROJECTION_DAYS_PER_WEEK,
): number {
  return Math.ceil(round((requiredDays * fullTimeDaysPerWeek) / 7));
}

/** 부동소수 오차 정리(소수 9자리) */
function round(value: number): number {
  return Math.round(value * 1e9) / 1e9;
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

// ---------------------------------------------------------------- 기간 판정

function evaluatePeriod(period: WorkPeriodInput, index: number): PeriodResult {
  const errors: string[] = [];
  const start = toDayNumber(period.startDate);
  const end = toDayNumber(period.endDate);
  if (start === null) errors.push('시작일 형식이 맞지 않아요.');
  if (end === null) errors.push('종료일 형식이 맞지 않아요.');
  if (start !== null && end !== null && end < start) errors.push('종료일이 시작일보다 빨라요.');
  if (!isPostcode(period.postcode)) errors.push('우편번호는 4자리 숫자로 넣어주세요.');
  const fte = period.fullTimeDaysPerWeek;
  if (!Number.isInteger(fte) || fte < 1 || fte > 7)
    errors.push('풀타임 주 근무일 수는 1~7일로 넣어주세요.');

  const calendarDays = errors.length === 0 && start !== null && end !== null ? end - start + 1 : 0;
  let workedDays = 0;
  if (errors.length === 0) {
    if (period.daysMode === 'fullTime') {
      const unpaid = period.unpaidDaysOff ?? 0;
      if (!isNonNegativeNumber(unpaid)) {
        errors.push('무급으로 쉰 날 수는 0 이상으로 넣어주세요.');
      } else {
        workedDays = round((calendarDays * fte) / 7 - unpaid);
        if (workedDays < 0) errors.push('무급으로 쉰 날이 기간의 근무일보다 많아요.');
      }
    } else {
      const worked = period.daysWorked;
      if (!isNonNegativeNumber(worked)) {
        errors.push('일한 날 수를 0 이상으로 넣어주세요.');
      } else if (worked > calendarDays) {
        errors.push(`일한 날 수(${worked}일)가 기간의 달력 일수(${calendarDays}일)보다 많아요.`);
      } else {
        workedDays = worked;
      }
    }
  }

  if (errors.length > 0) {
    return {
      index,
      verdict: 'check',
      reasons: ['입력을 고쳐야 계산할 수 있어요.'],
      sourceIds: [],
      calendarDays: 0,
      workedDays: 0,
      recognisedDays: 0,
      tableMatches: [],
      inputErrors: errors,
    };
  }

  const industry = industryById(period.industry);
  const recognisedDays = round(recognisedFromWorked(workedDays, fte));
  const reasons: string[] = [];
  const sourceIds = new Set<SourceId>(industry.sourceIds);
  let verdict: PeriodVerdict;
  let tableMatches: TableMatch[] = [];

  if (industry.tables.length === 0) {
    verdict = 'check';
    reasons.push(industry.alwaysCheckReason ?? '계산기로 판단할 수 없는 업종이에요.');
  } else {
    tableMatches = industry.tables
      .map((tableId) => matchTable(tableId, period.postcode))
      .filter((match): match is TableMatch => match !== null);
    const tableNames = [
      ...new Set(industry.tables.map((tableId) => AREA_TABLES[tableId].label)),
    ].join('·');
    if (tableMatches.length > 0) {
      verdict = 'recognised';
      const first = tableMatches[0];
      reasons.push(
        first.by === 'state'
          ? `${period.postcode}은(는) 주 전체가 인정되는 지역이에요(${AREA_TABLES[first.tableId].title}).`
          : `${period.postcode}은(는) ${AREA_TABLES[first.tableId].title}에 있어요.`,
      );
      if (industry.workFrom && period.startDate < industry.workFrom) {
        verdict = 'check';
        reasons.push(`관광·숙박 지역 표는 ${industry.workFrom} 이후 일한 것만 인정돼요.`);
      }
    } else {
      verdict = 'not_recognised';
      reasons.push(`${period.postcode}은(는) 이 업종이 대조하는 ${tableNames} 표에 없어요.`);
      if (industry.id === 'hospitality' && matchTable('regional-4', period.postcode)) {
        reasons.push('지방 표에는 있지만, 호텔·식당·카페 일은 북부·원격지 표에 있어야 인정돼요.');
      }
      if (industry.tables.includes('regional-4')) {
        reasons.push(
          '노퍽섬(Norfolk Island)에서 일했다면 섬 전체가 인정되니 공식 표를 확인하세요.',
        );
      }
    }
  }

  const pay = PAY_METHODS[period.payMethod];
  if (pay.checkReason && verdict !== 'not_recognised') {
    verdict = 'check';
    reasons.push(pay.checkReason);
    for (const id of pay.sourceIds) sourceIds.add(id);
  }

  return {
    index,
    verdict,
    reasons,
    sourceIds: [...sourceIds],
    calendarDays,
    workedDays,
    recognisedDays,
    tableMatches,
    inputErrors: [],
  };
}

function findOverlaps(periods: WorkPeriodInput[], results: PeriodResult[]): [number, number][] {
  const overlaps: [number, number][] = [];
  for (let i = 0; i < periods.length; i += 1) {
    if (results[i].inputErrors.length > 0) continue;
    for (let j = i + 1; j < periods.length; j += 1) {
      if (results[j].inputErrors.length > 0) continue;
      const a = periods[i];
      const b = periods[j];
      if (a.startDate <= b.endDate && b.startDate <= a.endDate) overlaps.push([i, j]);
    }
  }
  return overlaps;
}

// ---------------------------------------------------------------- 경로 판정

interface Totals {
  all: number;
  confirmed: number;
  span: number;
  firstStart: string | null;
}

function evaluateRoute(
  routeId: RouteId,
  input: CalculatorInput,
  totals: Totals,
  today: string,
): RouteResult {
  const route = ROUTES[routeId];
  const required = route.requiredDays[input.target];
  const base = {
    id: routeId,
    label: route.label,
    requiredDays: required,
    workedDaysTarget: workedDaysTarget(required),
    sourceIds: route.sourceIds,
  };
  const deadline = routeId === 'direct' ? DIRECT_ROUTE_DEADLINE.date : input.visaExpiry;

  if (routeId === 'direct' && today >= NEW_REQUIREMENT_START) {
    return {
      ...base,
      status: 'closed',
      reasons: [`${DIRECT_ROUTE_DEADLINE.date} 23:59(캔버라 시간)에 바로 신청이 마감됐어요.`],
      remainingDays: 0,
      projectedDate: null,
      deadline,
      beforeDeadline: false,
    };
  }

  const reasons: string[] = [];
  const margin = (ROUNDING_MARGIN_WORKED_DAYS * 7) / PROJECTION_DAYS_PER_WEEK;
  const spanShort = totals.span < required;
  let status: RouteStatus;

  if (totals.all < required - margin) {
    status = 'short';
    reasons.push(`인정 일수 합계가 ${required}일보다 적어요.`);
  } else if (spanShort && route.minSpanConfirmed[input.target]) {
    status = 'short';
    reasons.push(
      `근무 기간 전체(첫 시작일~마지막 종료일)가 ${required}일보다 짧으면 채울 수 없어요.`,
    );
  } else if (spanShort) {
    status = 'check';
    reasons.push(
      `${required}일 기준에서도 근무 기간 전체가 ${required}일 이상이어야 하는지 공식 문구로 확인되지 않았어요.`,
    );
  } else if (totals.all < required) {
    status = 'check';
    reasons.push(
      '목표에 아주 가까워요. 공식 반올림 기준이 없어서 하루 차이로 결과가 달라질 수 있어요.',
    );
  } else if (totals.confirmed < required) {
    status = 'check';
    reasons.push('"확인 필요" 기간까지 인정돼야 기준을 채워요.');
  } else {
    status = 'met';
  }

  const remainingByDays = Math.max(0, Math.ceil(round(required - totals.all)));
  const remainingBySpan = Math.max(0, required - totals.span);
  const remainingDays = status === 'met' ? 0 : Math.max(remainingByDays, remainingBySpan);

  let projectedDate: string | null = null;
  if (status !== 'met' && remainingDays > 0) {
    // 오늘까지의 근무는 입력에 있다고 보고, 내일부터 주 5일 풀타임으로 일한다고 가정한다.
    // 주 5일 풀타임이면 인정 일수가 달력 일수와 같게 늘어나므로 예상 날짜 = 오늘 + 남은 일수.
    const byDays = addDays(today, remainingByDays);
    const firstStart = totals.firstStart ?? addDays(today, 1);
    const bySpan = addDays(firstStart, required - 1);
    projectedDate = byDays > bySpan ? byDays : bySpan;
  }

  const finishDate = projectedDate ?? (remainingDays === 0 ? today : null);
  const beforeDeadline = deadline === null || finishDate === null ? null : finishDate <= deadline;

  return { ...base, status, reasons, remainingDays, projectedDate, deadline, beforeDeadline };
}

// ---------------------------------------------------------------- 진입점

export function calculate(input: CalculatorInput, options: CalculatorOptions): CalculatorResult {
  const { today } = options;
  if (toDayNumber(today) === null) throw new Error(`today 형식이 아니다: ${today}`);
  const visaExpiryInvalid = input.visaExpiry !== null && toDayNumber(input.visaExpiry) === null;
  if (visaExpiryInvalid) input = { ...input, visaExpiry: null };

  const periods = input.periods.map((period, index) => evaluatePeriod(period, index));
  const hasInputErrors =
    visaExpiryInvalid || periods.some((period) => period.inputErrors.length > 0);
  const overlaps = findOverlaps(input.periods, periods);

  for (const [i, j] of overlaps) {
    for (const k of [i, j]) {
      const period = periods[k];
      if (period.verdict === 'recognised') period.verdict = 'check';
      const other = k === i ? j : i;
      period.reasons.push(
        `${other + 1}번 기간과 날짜가 겹쳐요. 같은 날 두 곳에서 일했다면 1일만 인정돼요.`,
      );
    }
  }

  const counted = periods.filter(
    (period) => period.inputErrors.length === 0 && period.verdict !== 'not_recognised',
  );
  const totalWorkedDays = round(counted.reduce((sum, period) => sum + period.workedDays, 0));
  const totalRecognisedDays = round(
    counted.reduce((sum, period) => sum + period.recognisedDays, 0),
  );
  const confirmedRecognisedDays = round(
    counted
      .filter((period) => period.verdict === 'recognised')
      .reduce((sum, period) => sum + period.recognisedDays, 0),
  );

  const countedInputs = counted.map((period) => input.periods[period.index]);
  let spanDays = 0;
  let firstStart: string | null = null;
  if (countedInputs.length > 0) {
    firstStart = countedInputs.reduce(
      (min, period) => (period.startDate < min ? period.startDate : min),
      countedInputs[0].startDate,
    );
    const lastEnd = countedInputs.reduce(
      (max, period) => (period.endDate > max ? period.endDate : max),
      countedInputs[0].endDate,
    );
    spanDays = calendarDaysBetween(firstStart, lastEnd);
  }

  const totals: Totals = {
    all: totalRecognisedDays,
    confirmed: confirmedRecognisedDays,
    span: spanDays,
    firstStart,
  };
  const routes: Record<RouteId, RouteResult> = {
    direct: evaluateRoute('direct', input, totals, today),
    registration: evaluateRoute('registration', input, totals, today),
  };
  const primaryRoute: RouteId = routes.direct.status === 'closed' ? 'registration' : 'direct';
  const primary = routes[primaryRoute];

  let overall: OverallStatus = primary.status === 'closed' ? 'check' : primary.status;
  const overallReasons = [...primary.reasons];
  if (hasInputErrors) {
    overall = 'check';
    overallReasons.unshift(
      visaExpiryInvalid
        ? '비자 만료일 형식이 맞지 않아요.'
        : '입력 오류가 있는 기간을 고쳐야 정확히 계산할 수 있어요.',
    );
  } else if (overlaps.length > 0 && overall === 'met') {
    overall = 'check';
  }
  if (overall === 'short') overallReasons.push(`${primary.remainingDays}일 더 필요해요.`);

  const assumptions: string[] = [
    '인정 일수는 "일한 날 × 7 ÷ 풀타임 주 근무일"로 달력 일수로 바꿔 셌어요(공식 원칙을 옮긴 우리 계산이에요).',
    '풀타임 주 근무일은 입력한 값(모르면 5일)을 썼어요.',
    '앞으로 주 5일 일한다고 가정했어요.',
    `일한 날 목표는 주 5일 기준으로 올림했어요(예: ${ROUTES.direct.requiredDays[input.target]}일 → ${workedDaysTarget(ROUTES.direct.requiredDays[input.target])}일). 목표보다 1일 안으로 모자라면 "확인 필요"로 표시해요.`,
  ];
  if (input.target === 'second') {
    assumptions.push('120일 기준도 88일 기준과 같은 방식으로 센다고 가정했어요.');
  }
  if (periods.some((period) => period.verdict === 'check' && period.inputErrors.length === 0)) {
    assumptions.push('"확인 필요" 기간도 인정된다고 보고 남은 일수를 계산했어요.');
  }
  if (periods.some((period) => period.tableMatches.some((match) => match.by === 'state'))) {
    assumptions.push(
      '주 전체가 인정되는 지역은 우편번호 첫 자리(SA 5, TAS 7, NT 08·09)로 주를 판단했어요.',
    );
  }
  if (input.visaExpiry === null) {
    assumptions.push(
      '비자 만료일을 넣지 않아 등록 후 신청 경로의 마감 전 여부는 판단하지 않았어요.',
    );
  }

  return {
    periods,
    totalWorkedDays,
    totalRecognisedDays,
    confirmedRecognisedDays,
    spanDays,
    overlaps,
    routes,
    primaryRoute,
    overall,
    overallReasons,
    assumptions,
    hasInputErrors,
  };
}
