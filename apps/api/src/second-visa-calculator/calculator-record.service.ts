import { Injectable } from '@nestjs/common';
import {
  CALCULATOR_DAYS_MODES,
  CALCULATOR_INDUSTRY_IDS,
  CALCULATOR_MAX_BODY_LENGTH,
  CALCULATOR_MAX_DAY_COUNT,
  CALCULATOR_MAX_PERIODS,
  CALCULATOR_PAY_METHODS,
  CALCULATOR_RECORD_FORMAT_VERSION,
  CALCULATOR_TARGETS,
  type CalculatorPeriodInput,
  type CalculatorRecord,
  type CalculatorRecordInput,
} from '@whol/contracts';
import { AppError, bad } from '../errors';
import { dateValue, exactObject } from '../validation';
import { CalculatorRecordRepository, CalculatorRecordRow } from './calculator-record.repository';

const PERIOD_KEYS = [
  'postcode',
  'industry',
  'startDate',
  'endDate',
  'daysMode',
  'unpaidDaysOff',
  'daysWorked',
  'fullTimeDaysPerWeek',
  'payMethod',
] as const;

function required(record: Record<string, unknown>, keys: readonly string[], prefix: string) {
  for (const key of keys) if (!(key in record)) throw bad(`${prefix}${key}`, 'required');
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], field: string): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value))
    throw bad(field, `must be one of ${allowed.join(', ')}`);
  return value as T;
}

function dateOrNull(value: unknown, field: string): string | null {
  return value === null ? null : dateValue(value, field);
}

function countOrNull(value: unknown, field: string): number | null {
  if (value === null) return null;
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > CALCULATOR_MAX_DAY_COUNT
  )
    throw bad(field, `integer 0-${CALCULATOR_MAX_DAY_COUNT} or null required`);
  return value;
}

function periodValue(value: unknown, index: number): CalculatorPeriodInput {
  const prefix = `input.periods[${index}].`;
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw bad(`input.periods[${index}]`, 'object required');
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record))
    if (!(PERIOD_KEYS as readonly string[]).includes(key))
      throw bad(`${prefix}${key}`, 'unknown field');
  required(record, PERIOD_KEYS, prefix);
  // 입력 중인 기록도 저장하므로 우편번호는 비어 있거나(아직 입력 전) 4자리 숫자다.
  if (typeof record.postcode !== 'string' || !/^(\d{4})?$/.test(record.postcode))
    throw bad(`${prefix}postcode`, 'empty or 4 digits required');
  const fte = record.fullTimeDaysPerWeek;
  if (typeof fte !== 'number' || !Number.isInteger(fte) || fte < 1 || fte > 7)
    throw bad(`${prefix}fullTimeDaysPerWeek`, 'integer 1-7 required');
  return {
    postcode: record.postcode,
    industry: oneOf(record.industry, CALCULATOR_INDUSTRY_IDS, `${prefix}industry`),
    startDate: dateOrNull(record.startDate, `${prefix}startDate`),
    endDate: dateOrNull(record.endDate, `${prefix}endDate`),
    daysMode: oneOf(record.daysMode, CALCULATOR_DAYS_MODES, `${prefix}daysMode`),
    unpaidDaysOff: countOrNull(record.unpaidDaysOff, `${prefix}unpaidDaysOff`),
    daysWorked: countOrNull(record.daysWorked, `${prefix}daysWorked`),
    fullTimeDaysPerWeek: fte,
    payMethod: oneOf(record.payMethod, CALCULATOR_PAY_METHODS, `${prefix}payMethod`),
  };
}

/** 저장할 입력값을 검증하고 허용된 필드만 담은 새 객체를 돌려준다. */
export function calculatorInputValue(value: unknown): CalculatorRecordInput {
  let record: Record<string, unknown>;
  try {
    record = exactObject(value, ['target', 'visaExpiry', 'periods']);
  } catch (error) {
    if (error instanceof AppError && Array.isArray(error.details)) {
      const detail = error.details[0] as { field: string; reason: string };
      throw bad(detail.field === 'body' ? 'input' : `input.${detail.field}`, detail.reason);
    }
    throw error;
  }
  required(record, ['target', 'visaExpiry', 'periods'], 'input.');
  if (!Array.isArray(record.periods)) throw bad('input.periods', 'array required');
  if (record.periods.length < 1 || record.periods.length > CALCULATOR_MAX_PERIODS)
    throw bad('input.periods', `1-${CALCULATOR_MAX_PERIODS} items required`);
  return {
    target: oneOf(record.target, CALCULATOR_TARGETS, 'input.target'),
    visaExpiry: dateOrNull(record.visaExpiry, 'input.visaExpiry'),
    periods: record.periods.map(periodValue),
  };
}

export function calculatorWriteValue(body: unknown): {
  input: CalculatorRecordInput;
  version: number | null;
} {
  // express 기본 한도(100KB)보다 작은 경로 전용 상한
  if (JSON.stringify(body ?? null).length > CALCULATOR_MAX_BODY_LENGTH)
    throw new AppError('PAYLOAD_TOO_LARGE', 413, 'Request body too large');
  const value = exactObject(body, ['formatVersion', 'input', 'version']);
  required(value, ['formatVersion', 'input', 'version'], '');
  if (value.formatVersion !== CALCULATOR_RECORD_FORMAT_VERSION)
    throw bad('formatVersion', `must be ${CALCULATOR_RECORD_FORMAT_VERSION}`);
  const version = value.version;
  if (
    version !== null &&
    (typeof version !== 'number' || !Number.isInteger(version) || version < 1)
  )
    throw bad('version', 'positive integer or null required');
  return { input: calculatorInputValue(value.input), version };
}

function toRecord(row: CalculatorRecordRow): CalculatorRecord {
  return {
    formatVersion: row.format_version,
    input: row.input as CalculatorRecordInput,
    version: row.version,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

@Injectable()
export class CalculatorRecordService {
  constructor(private readonly repository: CalculatorRecordRepository) {}

  async mine(userId: string): Promise<CalculatorRecord | null> {
    const row = await this.repository.find(userId);
    return row ? toRecord(row) : null;
  }

  /** version null은 새로 만들기(이미 있으면 충돌), 숫자는 그 버전 덮어쓰기(다르거나 없으면 충돌)다. */
  async save(userId: string, body: unknown): Promise<CalculatorRecord> {
    const { input, version } = calculatorWriteValue(body);
    const row =
      version === null
        ? await this.repository.insert(userId, CALCULATOR_RECORD_FORMAT_VERSION, input)
        : await this.repository.update(userId, version, CALCULATOR_RECORD_FORMAT_VERSION, input);
    if (row) return toRecord(row);
    if (version === null && !(await this.repository.find(userId)))
      throw new AppError('UNAUTHENTICATED', 401, 'User not found');
    throw new AppError('CONFLICT', 409, 'Calculator record version changed');
  }

  remove(userId: string): Promise<void> {
    return this.repository.delete(userId);
  }
}
