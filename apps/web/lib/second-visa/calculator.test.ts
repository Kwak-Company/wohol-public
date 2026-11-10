// 세컨 비자 계산 엔진 테스트. 실행: pnpm --filter web test:calculator
// 공식 예시(Specified work "How to count specified work")와 경계값을 고정한다.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  addDays,
  calculate,
  calendarDaysBetween,
  canberraToday,
  type CalculatorInput,
  type WorkPeriodInput,
} from './calculator.ts';
import { AREA_TABLES, matchTable, parsePostcodeCell, type AreaTableId } from './postcodes.ts';
import { INDUSTRIES, KEY_DATES, PAY_METHODS, ROUTES, SOURCES } from './rules.ts';

const TODAY = '2026-12-10';

function period(overrides: Partial<WorkPeriodInput>): WorkPeriodInput {
  return {
    postcode: '4670',
    industry: 'plant',
    startDate: '2026-06-01',
    endDate: '2026-08-27',
    daysMode: 'fullTime',
    unpaidDaysOff: 0,
    fullTimeDaysPerWeek: 5,
    payMethod: 'payslip',
    ...overrides,
  };
}

/** start부터 days일(양 끝 포함) 풀타임 기간 */
function fullTime(
  start: string,
  days: number,
  overrides: Partial<WorkPeriodInput> = {},
): WorkPeriodInput {
  return period({ startDate: start, endDate: addDays(start, days - 1), ...overrides });
}

function run(
  periods: WorkPeriodInput[],
  options: Partial<CalculatorInput> & { today?: string } = {},
) {
  const { today = TODAY, ...rest } = options;
  return calculate({ target: 'second', visaExpiry: '2027-05-01', periods, ...rest }, { today });
}

function near(actual: number, expected: number, digits = 2) {
  assert.equal(actual.toFixed(digits), expected.toFixed(digits));
}

describe('공식 예시', () => {
  test('Karsten: 88일 풀타임 → 충족', () => {
    const result = run([fullTime('2026-06-01', 88)]);
    assert.equal(result.periods[0].calendarDays, 88);
    assert.equal(result.totalRecognisedDays, 88);
    assert.equal(result.routes.direct.status, 'met');
    assert.equal(result.overall, 'met');
  });

  test('Kim: 주 2일로 3개월 → 부족', () => {
    const result = run([
      period({
        startDate: '2026-06-01',
        endDate: '2026-08-31',
        daysMode: 'manual',
        daysWorked: 26,
      }),
    ]);
    near(result.totalRecognisedDays, 36.4);
    assert.equal(result.routes.direct.status, 'short');
    assert.equal(result.overall, 'short');
    assert.equal(result.routes.direct.remainingDays, 52);
  });

  test('Karla: 120일 풀타임 + 2주에 5일 122일 → 61일, 합계 179일 이상(써드)', () => {
    const halfTimeWorked = (122 * 5) / 14;
    const result = calculate(
      {
        target: 'third',
        visaExpiry: '2027-05-01',
        periods: [
          fullTime('2026-01-01', 120),
          period({
            startDate: '2026-05-01',
            endDate: '2026-08-30',
            daysMode: 'manual',
            daysWorked: halfTimeWorked,
          }),
        ],
      },
      { today: TODAY },
    );
    assert.equal(result.periods[0].recognisedDays, 120);
    assert.equal(result.periods[1].calendarDays, 122);
    near(result.periods[1].recognisedDays, 61);
    assert.ok(result.totalRecognisedDays >= 179);
    assert.equal(result.routes.direct.requiredDays, 179);
    assert.equal(result.routes.direct.status, 'met');
    assert.equal(result.routes.registration.status, 'met');
    assert.equal(result.overall, 'met');
  });

  test('Petra: 88일 계약 중 무급 5일 + 다른 곳 5일 → 충족', () => {
    const contract = fullTime('2026-06-01', 88, { unpaidDaysOff: 5 });
    const extra = period({
      startDate: '2026-09-01',
      endDate: '2026-09-05',
      daysMode: 'manual',
      daysWorked: 5,
    });

    const onlyContract = run([contract]);
    near(onlyContract.totalRecognisedDays, 81);
    assert.equal(onlyContract.overall, 'short');

    const result = run([contract, extra]);
    near(result.totalRecognisedDays, 88);
    assert.equal(result.routes.direct.status, 'met');
    assert.equal(result.overall, 'met');
  });

  test('Jian: 주 5~6일로 3개월 → 충족(주별 상한 없음)', () => {
    const result = run([period({ daysMode: 'manual', daysWorked: 70 })]);
    assert.equal(result.totalRecognisedDays, 98);
    assert.equal(result.overall, 'met');
  });

  test('Sophia: 주 6일로 3개월 → 충족', () => {
    const result = run([period({ daysMode: 'manual', daysWorked: 75 })]);
    assert.equal(result.totalRecognisedDays, 105);
    assert.equal(result.overall, 'met');
  });

  test('2주 근무·2주 휴무 교대 → 28일', () => {
    const result = run([fullTime('2026-06-01', 28)]);
    assert.equal(result.periods[0].recognisedDays, 28);
    assert.equal(result.periods[0].verdict, 'recognised');
  });

  test('풀타임 주 5일 기준 일한 날 목표는 63·86·128일', () => {
    assert.equal(run([]).routes.direct.workedDaysTarget, 63);
    assert.equal(run([]).routes.registration.workedDaysTarget, 86);
    const third = calculate({ target: 'third', visaExpiry: null, periods: [] }, { today: TODAY });
    assert.equal(third.routes.direct.workedDaysTarget, 128);
  });
});

describe('경계값', () => {
  test('87일 → 부족, 88일 → 충족, 89일 → 충족', () => {
    assert.equal(run([fullTime('2026-06-01', 87)]).routes.direct.status, 'short');
    assert.equal(run([fullTime('2026-06-01', 88)]).routes.direct.status, 'met');
    assert.equal(run([fullTime('2026-06-01', 89)]).routes.direct.status, 'met');
  });

  test('119일 → 확인 필요(총 기간 120일 미만), 120일·121일 → 충족', () => {
    const r119 = run([fullTime('2026-01-01', 119)]);
    assert.equal(r119.routes.registration.status, 'check');
    assert.equal(r119.routes.direct.status, 'met');
    assert.equal(run([fullTime('2026-01-01', 120)]).routes.registration.status, 'met');
    assert.equal(run([fullTime('2026-01-01', 121)]).routes.registration.status, 'met');
  });

  test('목표 일한 날 63일 근처: 61일 부족, 62일 확인 필요, 63일 충족', () => {
    const at = (worked: number) =>
      run([
        period({
          startDate: '2026-06-01',
          endDate: '2026-09-08',
          daysMode: 'manual',
          daysWorked: worked,
        }),
      ]);
    assert.equal(at(61).routes.direct.status, 'short');
    assert.equal(at(62).routes.direct.status, 'check');
    assert.equal(at(62).overall, 'check');
    assert.equal(at(63).routes.direct.status, 'met');
  });

  test('88일 기준: 인정 일수가 넘쳐도 총 기간이 88일보다 짧으면 부족', () => {
    const result = run([
      period({
        startDate: '2026-06-01',
        endDate: '2026-08-24',
        daysMode: 'manual',
        daysWorked: 80,
      }),
    ]);
    assert.equal(result.spanDays, 85);
    assert.ok(result.totalRecognisedDays > 88);
    assert.equal(result.routes.direct.status, 'short');
    assert.equal(result.routes.direct.remainingDays, 3);
  });

  test('120일 기준: 인정 일수가 넘쳐도 총 기간이 120일보다 짧으면 확인 필요', () => {
    const result = run([
      period({
        startDate: '2026-06-01',
        endDate: '2026-09-08',
        daysMode: 'manual',
        daysWorked: 95,
      }),
    ]);
    assert.equal(result.spanDays, 100);
    assert.equal(result.totalRecognisedDays, 133);
    assert.equal(result.routes.registration.status, 'check');
  });

  test('179일 기준: 총 기간이 179일보다 짧으면 부족', () => {
    const result = calculate(
      {
        target: 'third',
        visaExpiry: null,
        periods: [
          period({
            startDate: '2026-01-01',
            endDate: addDays('2026-01-01', 149),
            daysMode: 'manual',
            daysWorked: 140,
          }),
        ],
      },
      { today: TODAY },
    );
    assert.equal(result.totalRecognisedDays, 196);
    assert.equal(result.routes.direct.status, 'short');
    assert.equal(result.routes.registration.status, 'short');
  });
});

describe('입력 판정', () => {
  test('일한 날 수가 달력 일수보다 많으면 입력 오류', () => {
    const result = run([
      period({
        startDate: '2026-06-01',
        endDate: '2026-06-10',
        daysMode: 'manual',
        daysWorked: 11,
      }),
    ]);
    assert.equal(result.hasInputErrors, true);
    assert.equal(result.periods[0].inputErrors.length, 1);
    assert.equal(result.overall, 'check');
  });

  test('풀타임 주 근무일보다 많이 일한 것은 오류가 아니다', () => {
    const result = run([
      period({ startDate: '2026-06-01', endDate: '2026-06-07', daysMode: 'manual', daysWorked: 7 }),
    ]);
    assert.equal(result.hasInputErrors, false);
    near(result.totalRecognisedDays, 9.8);
  });

  test('종료일이 시작일보다 빠르면 입력 오류', () => {
    const result = run([period({ startDate: '2026-06-10', endDate: '2026-06-01' })]);
    assert.equal(result.hasInputErrors, true);
  });

  test('기간이 겹치면 확인 필요', () => {
    const result = run([fullTime('2026-06-01', 88), fullTime('2026-08-01', 30)]);
    assert.deepEqual(result.overlaps, [[0, 1]]);
    assert.equal(result.periods[0].verdict, 'check');
    assert.equal(result.periods[1].verdict, 'check');
    assert.equal(result.overall, 'check');
  });

  test('ABN·현금 수령은 확인 필요', () => {
    for (const payMethod of ['abn', 'cash'] as const) {
      const result = run([fullTime('2026-06-01', 88, { payMethod })]);
      assert.equal(result.periods[0].verdict, 'check');
      assert.equal(result.overall, 'check');
      assert.ok(result.periods[0].sourceIds.includes('second-417'));
    }
  });

  test('업종 8~10번은 항상 확인 필요', () => {
    for (const industry of ['support', 'disaster', 'unknown'] as const) {
      const result = run([fullTime('2026-06-01', 88, { industry })]);
      assert.equal(result.periods[0].verdict, 'check', industry);
      assert.equal(result.totalRecognisedDays, 88);
      assert.equal(result.confirmedRecognisedDays, 0);
      assert.equal(result.overall, 'check');
    }
  });

  test('불인정 기간은 합계에서 뺀다', () => {
    const result = run([fullTime('2026-06-01', 88, { postcode: '2000' })]);
    assert.equal(result.periods[0].verdict, 'not_recognised');
    assert.equal(result.totalRecognisedDays, 0);
    assert.equal(result.overall, 'short');
  });

  test('판정마다 근거 출처 ID가 붙는다', () => {
    const result = run([fullTime('2026-06-01', 88)]);
    assert.deepEqual(result.periods[0].sourceIds, ['specified-work']);
    assert.ok(result.routes.direct.sourceIds.includes('registration-process'));
  });
});

describe('우편번호', () => {
  const verdictOf = (postcode: string, industry: WorkPeriodInput['industry'] = 'plant') =>
    run([fullTime('2026-06-01', 88, { postcode, industry })]).periods[0];

  test('범위 양 끝은 포함한다', () => {
    assert.equal(verdictOf('2311').verdict, 'recognised');
    assert.equal(verdictOf('2312').verdict, 'recognised');
    assert.equal(verdictOf('4417', 'hospitality').verdict, 'recognised');
    assert.equal(verdictOf('4420', 'hospitality').verdict, 'recognised');
    assert.equal(verdictOf('6799').verdict, 'recognised');
  });

  test('범위 밖은 불인정', () => {
    assert.equal(verdictOf('2313').verdict, 'not_recognised');
    assert.equal(verdictOf('2310').verdict, 'not_recognised');
    assert.equal(verdictOf('6800').verdict, 'not_recognised');
    assert.equal(verdictOf('2600').verdict, 'not_recognised');
  });

  test('주 전체 인정(SA, TAS, NT)', () => {
    assert.equal(verdictOf('5000').verdict, 'recognised');
    assert.equal(verdictOf('5000').tableMatches[0].by, 'state');
    assert.equal(verdictOf('7000').verdict, 'recognised');
    assert.equal(verdictOf('0800').verdict, 'recognised');
    assert.equal(verdictOf('0800', 'hospitality').verdict, 'recognised');
  });

  test('앞자리 0인 우편번호(0872)와 Table 2(4406)', () => {
    assert.equal(verdictOf('0872', 'hospitality').verdict, 'recognised');
    assert.equal(verdictOf('4406', 'hospitality').verdict, 'recognised');
    assert.equal(verdictOf('7215', 'hospitality').tableMatches[0].tableId, 'remote-2');
  });

  test('업종과 표가 맞지 않으면 불인정: 호텔 일인데 지방 표에만 있는 우편번호', () => {
    const hotel = verdictOf('4670', 'hospitality');
    assert.equal(verdictOf('4670').verdict, 'recognised');
    assert.equal(hotel.verdict, 'not_recognised');
    assert.ok(hotel.reasons.some((reason) => reason.includes('북부·원격지')));
  });

  test('지방 표에만 있는 4421은 호텔 일로는 불인정', () => {
    assert.equal(matchTable('regional-4', '4421')?.by, 'range');
    assert.equal(verdictOf('4421', 'hospitality').verdict, 'not_recognised');
  });

  test('모든 표 셀이 읽히고 범위가 올바르다', () => {
    for (const table of Object.values(AREA_TABLES)) {
      for (const row of table.rows) {
        if (row.postcodes === 'ALL') continue;
        const ranges = parsePostcodeCell(row.postcodes);
        assert.ok(ranges.length > 0, `${table.id} ${row.state}`);
        for (const [from, to] of ranges) assert.ok(from <= to);
      }
    }
    const ids: AreaTableId[] = ['remote-1', 'remote-2', 'northern-3', 'regional-4'];
    assert.deepEqual(Object.keys(AREA_TABLES).sort(), [...ids].sort());
  });
});

describe('예상 날짜와 경로', () => {
  const sixty = [fullTime('2026-10-01', 60)];

  test('2월 28일 전에 채우는 경우', () => {
    const result = run(sixty, { today: '2027-01-10' });
    assert.equal(result.routes.direct.remainingDays, 28);
    assert.equal(result.routes.direct.projectedDate, '2027-02-07');
    assert.equal(result.routes.direct.beforeDeadline, true);
  });

  test('2월 28일 뒤에 채우는 경우', () => {
    const result = run(sixty, { today: '2027-02-10' });
    assert.equal(result.routes.direct.projectedDate, '2027-03-10');
    assert.equal(result.routes.direct.beforeDeadline, false);
  });

  test('비자 만료일 전/후', () => {
    const before = run(sixty, { today: '2027-01-10', visaExpiry: '2027-04-01' });
    assert.equal(before.routes.registration.remainingDays, 60);
    assert.equal(before.routes.registration.projectedDate, '2027-03-11');
    assert.equal(before.routes.registration.beforeDeadline, true);

    const after = run(sixty, { today: '2027-01-10', visaExpiry: '2027-03-01' });
    assert.equal(after.routes.registration.beforeDeadline, false);

    const unknown = run(sixty, { today: '2027-01-10', visaExpiry: null });
    assert.equal(unknown.routes.registration.beforeDeadline, null);
  });

  test('총 기간 조건이 더 늦으면 그 날짜를 예상 날짜로 쓴다', () => {
    const result = run([
      period({ startDate: '2026-12-01', endDate: '2026-12-09', daysMode: 'manual', daysWorked: 9 }),
    ]);
    assert.equal(result.routes.direct.projectedDate, addDays('2026-12-01', 87));
  });

  test('이미 충족하면 예상 날짜 없이 마감 전으로 본다', () => {
    const result = run([fullTime('2026-06-01', 88)]);
    assert.equal(result.routes.direct.projectedDate, null);
    assert.equal(result.routes.direct.remainingDays, 0);
    assert.equal(result.routes.direct.beforeDeadline, true);
  });

  test('2027-02-28까지는 경로 ①이 열려 있다', () => {
    const result = run(sixty, { today: '2027-02-28' });
    assert.notEqual(result.routes.direct.status, 'closed');
    assert.equal(result.primaryRoute, 'direct');
  });

  test('2027-03-01부터 경로 ①은 마감됨, 전체 결과는 경로 ②로 본다', () => {
    const result = run([fullTime('2026-06-01', 88)], { today: '2027-03-01' });
    assert.equal(result.routes.direct.status, 'closed');
    assert.equal(result.routes.direct.projectedDate, null);
    assert.equal(result.primaryRoute, 'registration');
    assert.equal(result.overall, 'short');
    assert.equal(result.routes.registration.remainingDays, 32);
  });

  test('캔버라 시간으로 오늘을 구한다(2월 28일 23:59 AEDT 마감)', () => {
    assert.equal(canberraToday(new Date('2027-02-28T12:58:00Z')), '2027-02-28');
    assert.equal(canberraToday(new Date('2027-02-28T13:00:00Z')), '2027-03-01');
  });

  test('계산에 쓴 가정을 돌려준다', () => {
    const result = run(sixty);
    assert.ok(result.assumptions.some((text) => text.includes('주 5일')));
  });
});

describe('규칙 데이터', () => {
  test('필요 일수', () => {
    assert.deepEqual(ROUTES.direct.requiredDays, { second: 88, third: 179 });
    assert.deepEqual(ROUTES.registration.requiredDays, { second: 120, third: 179 });
  });

  test('업종 10개와 대조 표', () => {
    assert.equal(INDUSTRIES.length, 10);
    assert.deepEqual(
      INDUSTRIES.map((industry) => industry.order),
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    );
    assert.deepEqual(
      [...(INDUSTRIES.find((industry) => industry.id === 'hospitality')?.tables ?? [])].sort(),
      ['northern-3', 'remote-1', 'remote-2'],
    );
  });

  test('모든 출처 ID가 출처 목록에 있다', () => {
    const ids = new Set(Object.keys(SOURCES));
    const used = [
      ...INDUSTRIES.flatMap((industry) => industry.sourceIds),
      ...Object.values(ROUTES).flatMap((route) => route.sourceIds),
      ...Object.values(PAY_METHODS).flatMap((pay) => pay.sourceIds),
      ...KEY_DATES.map((date) => date.sourceId),
      ...Object.values(AREA_TABLES).map((table) => table.sourceId),
    ];
    for (const id of used) assert.ok(ids.has(id), id);
    for (const source of Object.values(SOURCES)) {
      assert.match(source.url, /^https:\/\/immi\.homeaffairs\.gov\.au\//);
      assert.ok(calendarDaysBetween(source.pageUpdated, source.checkedOn) > 0);
    }
  });
});
