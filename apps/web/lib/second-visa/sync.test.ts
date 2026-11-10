// 계산기 회원 기록 동기화 규칙 테스트. 실행: pnpm --filter web test:calculator
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { CalculatorRecord as ServerRecord } from '@whol/contracts';
import { emptyPeriod, emptyRecord, type CalculatorRecord } from './storage.ts';
import {
  fromServerRecord,
  hasInput,
  planLoginSync,
  sameInput,
  toRecordInput,
  toRecordWrite,
} from './sync.ts';

function filled(postcode = '4670'): CalculatorRecord {
  return {
    ...emptyRecord(new Date('2026-12-06T00:00:00Z')),
    visaExpiry: '2027-05-01',
    periods: [{ ...emptyPeriod(), postcode, startDate: '2026-06-01', endDate: '2026-08-27' }],
  };
}

function serverOf(record: CalculatorRecord, formatVersion = 1, version = 3): ServerRecord {
  return {
    formatVersion,
    input: toRecordInput(record),
    version,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-05T00:00:00.000Z',
  };
}

describe('서버 형식으로 바꾸기', () => {
  test('입력값만 보내고 결과·수정 시각은 보내지 않는다', () => {
    const write = toRecordWrite(filled(), null);
    assert.deepEqual(Object.keys(write).sort(), ['formatVersion', 'input', 'version']);
    assert.equal(write.version, null);
    assert.deepEqual(Object.keys(write.input).sort(), ['periods', 'target', 'visaExpiry']);
    assert.equal(toRecordWrite(filled(), 7).version, 7);
  });

  test('입력 중인 우편번호와 범위 밖 일수는 빈 칸으로 보낸다', () => {
    const record = filled('46');
    record.periods[0] = {
      ...record.periods[0],
      daysMode: 'manual',
      daysWorked: 10_000,
      unpaidDaysOff: 1.5,
      fullTimeDaysPerWeek: 9,
    };
    const [period] = toRecordInput(record).periods;
    assert.equal(period.postcode, '');
    assert.equal(period.daysWorked, null);
    assert.equal(period.unpaidDaysOff, null);
    assert.equal(period.fullTimeDaysPerWeek, 5);
  });

  test('서버 기록을 같은 화면 기록으로 다시 읽는다', () => {
    const record = filled();
    const parsed = fromServerRecord(serverOf(record));
    assert.ok(parsed.ok);
    assert.ok(sameInput(parsed.record, record));
    assert.equal(parsed.record.updatedAt, '2026-12-05T00:00:00.000Z');
  });

  test('모르는 형식 버전은 읽지 않는다', () => {
    assert.deepEqual(fromServerRecord(serverOf(filled(), 99)), {
      ok: false,
      reason: 'unsupported-version',
    });
    assert.deepEqual(fromServerRecord(serverOf(filled(), 0)), {
      ok: false,
      reason: 'unsupported-version',
    });
  });
});

describe('입력 여부', () => {
  test('처음 상태는 입력이 없다', () => {
    assert.equal(hasInput(emptyRecord()), false);
    assert.equal(hasInput({ ...emptyRecord(), updatedAt: '2030-01-01T00:00:00Z' }), false);
  });

  test('어느 칸이든 바꾸면 입력이 있다', () => {
    assert.equal(hasInput({ ...emptyRecord(), target: 'third' }), true);
    assert.equal(hasInput(filled()), true);
  });
});

describe('로그인할 때 브라우저 기록 옮기기', () => {
  const server = (record: CalculatorRecord) => fromServerRecord(serverOf(record));

  test('브라우저 기록만 있으면 서버에 올린다', () => {
    assert.deepEqual(planLoginSync(filled(), null), { kind: 'upload', record: filled() });
  });

  test('둘 다 있고 내용이 다르면 묻는다', () => {
    const plan = planLoginSync(filled('4670'), server(filled('2850')));
    assert.equal(plan.kind, 'ask');
  });

  test('둘 다 있지만 내용이 같으면 묻지 않고 서버 기록을 쓴다', () => {
    assert.equal(planLoginSync(filled(), server(filled())).kind, 'use-server');
  });

  test('서버 기록만 있으면 서버 기록을 쓴다', () => {
    assert.equal(planLoginSync(null, server(filled())).kind, 'use-server');
    assert.equal(planLoginSync(emptyRecord(), server(filled())).kind, 'use-server');
  });

  test('빈 브라우저 기록은 옮기지 않는다', () => {
    assert.deepEqual(planLoginSync(emptyRecord(), null), { kind: 'empty' });
  });

  test('서버 기록 형식을 읽을 수 없으면 브라우저 기록을 올리거나 새로 시작한다', () => {
    const unreadable = fromServerRecord(serverOf(filled(), 99));
    assert.equal(planLoginSync(filled(), unreadable).kind, 'upload');
    assert.equal(planLoginSync(null, unreadable).kind, 'empty');
  });
});
