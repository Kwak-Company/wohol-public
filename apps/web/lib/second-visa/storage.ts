// 세컨 비자 계산기 입력 저장 형식(PRD-second-visa-calculator F5).
// 비로그인은 localStorage에, 로그인 회원은 서버에 같은 형식으로 저장한다(Step 3).
// 계산 결과는 저장하지 않는다. 규칙이 바뀌면 결과도 바뀌어야 하므로 매번 다시 계산한다.
//
// Next 빌드와 `node --test`(타입 제거 실행)가 함께 쓰므로 Next 전용 기능이나 경로 별칭(@/)을 쓰지 않는다.
import type { CalculatorInput, DaysMode, WorkPeriodInput } from './calculator.ts';
import {
  DEFAULT_FULL_TIME_DAYS_PER_WEEK,
  INDUSTRIES,
  PAY_METHODS,
  type IndustryId,
  type PayMethod,
  type Target,
} from './rules.ts';

/** 저장 형식 버전. 필드 의미가 바뀌면 올리고 parseRecord에서 옛 형식을 변환한다. */
export const RECORD_FORMAT_VERSION = 1;
/** 비로그인 저장 위치(localStorage 키) */
export const LOCAL_STORAGE_KEY = 'whol:second-visa-calculator';
/** 근무 기간 개수 상한(서버 검증과 같게 둔다) */
export const MAX_PERIODS = 30;

/** 입력 중인 근무 기간. 아직 채우지 않은 칸은 null이다. */
export interface PeriodDraft {
  postcode: string;
  industry: IndustryId;
  startDate: string | null;
  endDate: string | null;
  daysMode: DaysMode;
  /** daysMode 'fullTime'일 때 무급으로 쉰 날 수 */
  unpaidDaysOff: number | null;
  /** daysMode 'manual'일 때 일한 날 수 */
  daysWorked: number | null;
  fullTimeDaysPerWeek: number;
  payMethod: PayMethod;
}

export interface CalculatorRecord {
  version: typeof RECORD_FORMAT_VERSION;
  target: Target;
  visaExpiry: string | null;
  periods: PeriodDraft[];
  /** 마지막 수정 시각(ISO 8601) */
  updatedAt: string;
}

export function emptyPeriod(): PeriodDraft {
  return {
    postcode: '',
    industry: 'plant',
    startDate: null,
    endDate: null,
    daysMode: 'fullTime',
    unpaidDaysOff: 0,
    daysWorked: null,
    fullTimeDaysPerWeek: DEFAULT_FULL_TIME_DAYS_PER_WEEK,
    payMethod: 'payslip',
  };
}

export function emptyRecord(now: Date = new Date()): CalculatorRecord {
  return {
    version: RECORD_FORMAT_VERSION,
    target: 'second',
    visaExpiry: null,
    periods: [emptyPeriod()],
    updatedAt: now.toISOString(),
  };
}

// ---------------------------------------------------------------- 읽기

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const INDUSTRY_IDS = new Set<string>(INDUSTRIES.map((industry) => industry.id));

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function dateOrNull(value: unknown): string | null {
  return typeof value === 'string' && DATE_PATTERN.test(value) ? value : null;
}

function countOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10_000
    ? value
    : null;
}

function parsePeriod(value: unknown): PeriodDraft | null {
  if (!isObject(value)) return null;
  const base = emptyPeriod();
  const fte = value.fullTimeDaysPerWeek;
  return {
    postcode:
      typeof value.postcode === 'string' ? value.postcode.replace(/\D/g, '').slice(0, 4) : '',
    industry:
      typeof value.industry === 'string' && INDUSTRY_IDS.has(value.industry)
        ? (value.industry as IndustryId)
        : base.industry,
    startDate: dateOrNull(value.startDate),
    endDate: dateOrNull(value.endDate),
    daysMode: value.daysMode === 'manual' ? 'manual' : 'fullTime',
    unpaidDaysOff:
      value.unpaidDaysOff === undefined ? base.unpaidDaysOff : countOrNull(value.unpaidDaysOff),
    daysWorked: countOrNull(value.daysWorked),
    fullTimeDaysPerWeek:
      typeof fte === 'number' && Number.isInteger(fte) && fte >= 1 && fte <= 7
        ? fte
        : base.fullTimeDaysPerWeek,
    payMethod:
      typeof value.payMethod === 'string' && value.payMethod in PAY_METHODS
        ? (value.payMethod as PayMethod)
        : base.payMethod,
  };
}

/**
 * 옛 형식 → 다음 형식 변환. 키는 변환 전 버전이다. 형식을 올리면 여기에 변환을 더한다
 * (예: 2: (v) => ({ ...v, version: 3, 새필드: 기본값 })). 지금은 1이 처음 형식이라 비어 있다.
 */
const MIGRATIONS: Record<number, (value: Record<string, unknown>) => Record<string, unknown>> = {};

/** 현재 형식으로 바꾼다. 변환할 수 없는 버전(더 새 버전 포함)이면 null */
function migrate(value: Record<string, unknown>): Record<string, unknown> | null {
  let current = value;
  for (let step = 0; step <= RECORD_FORMAT_VERSION; step += 1) {
    if (current.version === RECORD_FORMAT_VERSION) return current;
    const version = current.version;
    const next = typeof version === 'number' ? MIGRATIONS[version] : undefined;
    if (!next) return null;
    current = next(current);
  }
  return null;
}

export type ParseRecordResult =
  | { ok: true; record: CalculatorRecord }
  | { ok: false; reason: 'empty' | 'invalid' | 'unsupported-version' };

/**
 * 저장된 값(JSON 문자열을 푼 값)을 읽는다. 잘못된 칸은 기본값이나 빈 칸으로 바꾼다.
 * 모르는 버전이면 읽지 않고 'unsupported-version'을 돌려준다(화면은 새로 시작하도록 안내한다).
 */
export function parseRecord(input: unknown): ParseRecordResult {
  if (input === null || input === undefined) return { ok: false, reason: 'empty' };
  if (!isObject(input)) return { ok: false, reason: 'invalid' };
  const value = migrate(input);
  if (!value) return { ok: false, reason: 'unsupported-version' };
  if (!Array.isArray(value.periods)) return { ok: false, reason: 'invalid' };
  const periods = value.periods
    .slice(0, MAX_PERIODS)
    .map(parsePeriod)
    .filter((period): period is PeriodDraft => period !== null);
  return {
    ok: true,
    record: {
      version: RECORD_FORMAT_VERSION,
      target: value.target === 'third' ? 'third' : 'second',
      visaExpiry: dateOrNull(value.visaExpiry),
      periods: periods.length > 0 ? periods : [emptyPeriod()],
      updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : new Date(0).toISOString(),
    },
  };
}

/** localStorage 문자열을 읽는다. JSON이 깨졌으면 'invalid' */
export function parseStoredRecord(raw: string | null): ParseRecordResult {
  if (raw === null || raw === '') return { ok: false, reason: 'empty' };
  try {
    return parseRecord(JSON.parse(raw));
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}

// ---------------------------------------------------------------- 계산 입력으로 바꾸기

/** 기간마다 아직 채우지 않은 칸 이름. 모두 채워야 계산한다. */
export function missingFields(period: PeriodDraft): string[] {
  const missing: string[] = [];
  if (period.postcode === '') missing.push('우편번호');
  if (period.startDate === null) missing.push('시작일');
  if (period.endDate === null) missing.push('종료일');
  if (period.daysMode === 'manual' && period.daysWorked === null) missing.push('일한 날 수');
  return missing;
}

export function isRecordComplete(record: CalculatorRecord): boolean {
  return (
    record.periods.length > 0 &&
    record.periods.every((period) => missingFields(period).length === 0)
  );
}

/** 계산 엔진 입력으로 바꾼다. 빈 칸은 엔진이 입력 오류로 잡도록 빈 문자열로 넘긴다. */
export function toCalculatorInput(record: CalculatorRecord): CalculatorInput {
  return {
    target: record.target,
    visaExpiry: record.visaExpiry,
    periods: record.periods.map(
      (period): WorkPeriodInput => ({
        postcode: period.postcode,
        industry: period.industry,
        startDate: period.startDate ?? '',
        endDate: period.endDate ?? '',
        daysMode: period.daysMode,
        unpaidDaysOff: period.daysMode === 'fullTime' ? (period.unpaidDaysOff ?? 0) : undefined,
        daysWorked: period.daysMode === 'manual' ? (period.daysWorked ?? undefined) : undefined,
        fullTimeDaysPerWeek: period.fullTimeDaysPerWeek,
        payMethod: period.payMethod,
      }),
    ),
  };
}
