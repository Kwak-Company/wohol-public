// 계산기 입력 저장 형식 테스트. 실행: pnpm --filter web test:calculator
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { calculate } from './calculator.ts';
import {
  LOCAL_STORAGE_KEY,
  RECORD_FORMAT_VERSION,
  emptyPeriod,
  emptyRecord,
  isRecordComplete,
  missingFields,
  parseRecord,
  parseStoredRecord,
  toCalculatorInput,
  type CalculatorRecord,
} from './storage.ts';

function filledRecord(): CalculatorRecord {
  return {
    ...emptyRecord(new Date('2026-12-06T00:00:00Z')),
    visaExpiry: '2027-05-01',
    periods: [
      { ...emptyPeriod(), postcode: '4670', startDate: '2026-06-01', endDate: '2026-08-27' },
    ],
  };
}

describe('저장 형식', () => {
  test('버전 번호와 키가 있다', () => {
    assert.equal(RECORD_FORMAT_VERSION, 1);
    assert.equal(emptyRecord().version, RECORD_FORMAT_VERSION);
    assert.ok(LOCAL_STORAGE_KEY.length > 0);
  });

  test('저장한 값을 그대로 다시 읽는다', () => {
    const record = filledRecord();
    const parsed = parseStoredRecord(JSON.stringify(record));
    assert.deepEqual(parsed, { ok: true, record });
  });

  test('비어 있거나 깨진 값, 모르는 버전은 읽지 않는다', () => {
    assert.deepEqual(parseStoredRecord(null), { ok: false, reason: 'empty' });
    assert.deepEqual(parseStoredRecord('{oops'), { ok: false, reason: 'invalid' });
    assert.deepEqual(parseRecord({ ...filledRecord(), version: 2 }), {
      ok: false,
      reason: 'unsupported-version',
    });
    assert.deepEqual(parseRecord({ version: 1 }), { ok: false, reason: 'invalid' });
  });

  test('잘못된 칸은 기본값이나 빈 칸으로 바꾼다', () => {
    const parsed = parseRecord({
      version: 1,
      target: 'fourth',
      visaExpiry: '2027/05/01',
      periods: [
        {
          postcode: '46a70x',
          industry: 'space',
          startDate: 'yesterday',
          daysMode: 'manual',
          daysWorked: -3,
          fullTimeDaysPerWeek: 9,
          payMethod: 'crypto',
        },
        'not a period',
      ],
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.record.target, 'second');
    assert.equal(parsed.record.visaExpiry, null);
    assert.equal(parsed.record.periods.length, 1);
    const [period] = parsed.record.periods;
    assert.equal(period.postcode, '4670');
    assert.equal(period.industry, 'plant');
    assert.equal(period.startDate, null);
    assert.equal(period.daysWorked, null);
    assert.equal(period.fullTimeDaysPerWeek, 5);
    assert.equal(period.payMethod, 'payslip');
  });
});

describe('계산 입력으로 바꾸기', () => {
  test('빈 칸이 있으면 완성되지 않은 기록이다', () => {
    assert.deepEqual(missingFields(emptyPeriod()), ['우편번호', '시작일', '종료일']);
    assert.deepEqual(missingFields({ ...emptyPeriod(), daysMode: 'manual' }), [
      '우편번호',
      '시작일',
      '종료일',
      '일한 날 수',
    ]);
    assert.equal(isRecordComplete(emptyRecord()), false);
    assert.equal(isRecordComplete(filledRecord()), true);
  });

  test('완성된 기록은 엔진 결과를 낸다', () => {
    const result = calculate(toCalculatorInput(filledRecord()), { today: '2026-12-10' });
    assert.equal(result.hasInputErrors, false);
    assert.equal(result.periods[0].verdict, 'recognised');
    assert.equal(result.spanDays, 88);
  });

  test('일한 날 입력 방식에 맞는 값만 넘긴다', () => {
    const record = filledRecord();
    record.periods[0] = {
      ...record.periods[0],
      daysMode: 'manual',
      daysWorked: 40,
      unpaidDaysOff: 3,
    };
    const [period] = toCalculatorInput(record).periods;
    assert.equal(period.daysWorked, 40);
    assert.equal(period.unpaidDaysOff, undefined);
  });
});
