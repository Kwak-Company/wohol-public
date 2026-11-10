// 세컨 비자 계산기 회원 기록 동기화 규칙(PRD-second-visa-calculator F5, Step 3).
// 브라우저 저장 형식(storage.ts)과 서버 API 계약(@whol/contracts의 CalculatorRecord*) 사이 변환과
// 로그인할 때 브라우저 기록을 어떻게 옮길지 정하는 순수 함수만 둔다. 화면 상태와 네트워크는 calculator.tsx가 다룬다.
//
// `node --test`(타입 제거 실행)도 이 파일을 읽으므로 @whol/contracts에서는 타입만 가져온다.
import type {
  CalculatorRecord as ServerRecord,
  CalculatorRecordInput,
  CalculatorRecordWrite,
} from '@whol/contracts';
import {
  RECORD_FORMAT_VERSION,
  emptyRecord,
  MAX_PERIODS,
  parseRecord,
  type CalculatorRecord,
  type ParseRecordResult,
  type PeriodDraft,
} from './storage.ts';

/** 서버가 받는 일수 상한(CALCULATOR_MAX_DAY_COUNT와 같게 둔다) */
const MAX_DAY_COUNT = 9999;

function dayCount(value: number | null): number | null {
  return value !== null && Number.isInteger(value) && value >= 0 && value <= MAX_DAY_COUNT
    ? value
    : null;
}

function toPeriodInput(period: PeriodDraft): CalculatorRecordInput['periods'][number] {
  return {
    // 서버는 '' 또는 4자리만 받는다. 입력 중인 1~3자리는 아직 비어 있는 것으로 보낸다.
    postcode: /^\d{4}$/.test(period.postcode) ? period.postcode : '',
    industry: period.industry,
    startDate: period.startDate,
    endDate: period.endDate,
    daysMode: period.daysMode,
    unpaidDaysOff: dayCount(period.unpaidDaysOff),
    daysWorked: dayCount(period.daysWorked),
    fullTimeDaysPerWeek:
      Number.isInteger(period.fullTimeDaysPerWeek) &&
      period.fullTimeDaysPerWeek >= 1 &&
      period.fullTimeDaysPerWeek <= 7
        ? period.fullTimeDaysPerWeek
        : 5,
    payMethod: period.payMethod,
  };
}

/** 브라우저 기록을 서버 입력값으로 바꾼다. 계산 결과나 수정 시각은 보내지 않는다. */
export function toRecordInput(record: CalculatorRecord): CalculatorRecordInput {
  return {
    target: record.target,
    visaExpiry: record.visaExpiry,
    periods: record.periods.slice(0, MAX_PERIODS).map(toPeriodInput),
  };
}

/** PUT 본문. serverVersion이 null이면 새로 만들고, 숫자면 그 버전을 덮어쓴다. */
export function toRecordWrite(
  record: CalculatorRecord,
  serverVersion: number | null,
): CalculatorRecordWrite {
  return {
    formatVersion: RECORD_FORMAT_VERSION,
    input: toRecordInput(record),
    version: serverVersion,
  };
}

/**
 * 서버 기록을 화면 기록으로 읽는다. 형식 버전이 다르면 parseRecord가 변환하거나
 * 'unsupported-version'을 돌려준다(화면은 새로 시작하도록 안내한다).
 */
export function fromServerRecord(server: ServerRecord): ParseRecordResult {
  const input: unknown = server.input;
  const fields = typeof input === 'object' && input !== null ? input : {};
  return parseRecord({ ...fields, version: server.formatVersion, updatedAt: server.updatedAt });
}

function comparable(record: CalculatorRecord): string {
  return JSON.stringify(toRecordInput(record));
}

/** 아무것도 넣지 않은 처음 상태가 아니면 true. 빈 기록은 옮기거나 물어볼 필요가 없다. */
export function hasInput(record: CalculatorRecord): boolean {
  return comparable(record) !== comparable(emptyRecord());
}

/** 두 기록의 입력값이 같으면 true(수정 시각은 보지 않는다) */
export function sameInput(a: CalculatorRecord, b: CalculatorRecord): boolean {
  return comparable(a) === comparable(b);
}

/** 로그인 상태로 들어왔을 때 할 일 */
export type LoginSyncPlan =
  /** 서버 기록을 보여준다(브라우저 기록이 있었다면 같은 내용이므로 지운다) */
  | { kind: 'use-server'; record: CalculatorRecord }
  /** 브라우저 기록을 서버에 저장하고 브라우저 기록을 지운다 */
  | { kind: 'upload'; record: CalculatorRecord }
  /** "이 폰의 기록 / 저장된 기록" 중 무엇을 쓸지 묻는다 */
  | { kind: 'ask'; local: CalculatorRecord; server: CalculatorRecord }
  /** 둘 다 없다. 빈 기록으로 시작한다 */
  | { kind: 'empty' };

/**
 * local: 이 브라우저에 저장된 기록(없거나 빈 기록이면 null)
 * server: 서버 기록을 fromServerRecord로 읽은 결과(서버에 기록이 없으면 null)
 *
 * 서버 기록이 있지만 형식을 읽을 수 없으면 서버 기록이 없는 것처럼 다룬다.
 * 이때 저장은 서버 행 버전으로 덮어써야 하므로 호출하는 쪽이 행 버전을 따로 기억한다.
 */
export function planLoginSync(
  local: CalculatorRecord | null,
  server: ParseRecordResult | null,
): LoginSyncPlan {
  const localRecord = local && hasInput(local) ? local : null;
  const serverRecord = server?.ok ? server.record : null;
  if (localRecord && serverRecord) {
    return sameInput(localRecord, serverRecord)
      ? { kind: 'use-server', record: serverRecord }
      : { kind: 'ask', local: localRecord, server: serverRecord };
  }
  if (localRecord) return { kind: 'upload', record: localRecord };
  if (serverRecord) return { kind: 'use-server', record: serverRecord };
  return { kind: 'empty' };
}
