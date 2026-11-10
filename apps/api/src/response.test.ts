import test from 'node:test';
import assert from 'node:assert/strict';
import { lastValueFrom, of } from 'rxjs';
import { SuccessEnvelopeInterceptor } from './response.interceptor';
import { AppError, ErrorFilter } from './errors';
import { StatusService } from './status/status.service';
import { PgStatusRepository } from './status/status.repository';
import { koreanToday } from './validation';

test('today approvals group application dates by medical status', async () => {
  const today = koreanToday();
  const repository = {
    groupedDays: async () => [],
    summaries: async () => [],
    todayApprovals: async () => [
      { medical_work_planned: false, applied_on: '2026-08-12', approved_count: 2 },
      { medical_work_planned: true, applied_on: '2026-08-05', approved_count: 1 },
    ],
  } as unknown as PgStatusRepository;
  const result = await new StatusService(repository).status(1);
  assert.equal(result.asOfDate, today);
  assert.deepEqual(result.groups[0].todayApprovals, [{ appliedOn: '2026-08-12', count: 2 }]);
  assert.deepEqual(result.groups[1].todayApprovals, [{ appliedOn: '2026-08-05', count: 1 }]);
});

test('status days expose gender counts and group totals', async () => {
  const empty = { pending_male: 0, pending_female: 0, pending_unknown: 0 };
  const repository = {
    groupedDays: async () => [
      {
        medical_work_planned: false,
        applied_on: '2026-07-13',
        approved_count: 3,
        pending_count: 1,
        latest_approved_on: '2026-09-25',
        approved_male: 1,
        approved_female: 1,
        approved_unknown: 1,
        pending_male: 0,
        pending_female: 0,
        pending_unknown: 1,
      },
      {
        medical_work_planned: false,
        applied_on: '2026-07-11',
        approved_count: 1,
        pending_count: 0,
        latest_approved_on: '2026-09-25',
        approved_male: 0,
        approved_female: 1,
        approved_unknown: 0,
        ...empty,
      },
    ],
    summaries: async () => [],
    todayApprovals: async () => [],
  } as unknown as PgStatusRepository;
  const result = await new StatusService(repository).status(1);
  assert.deepEqual(result.groups[0].days[0].approvedGender, { male: 1, female: 1, unknown: 1 });
  assert.deepEqual(result.groups[0].approvedGender, { male: 1, female: 2, unknown: 1 });
  assert.deepEqual(result.groups[0].pendingGender, { male: 0, female: 0, unknown: 1 });
});

test('successful JSON response is wrapped once', async () => {
  const interceptor = new SuccessEnvelopeInterceptor();
  const result = await lastValueFrom(
    interceptor.intercept({} as never, { handle: () => of({ cases: [] }) } as never),
  );
  assert.deepEqual(result, { success: true, data: { cases: [] } });
});

test('application errors use the common failure envelope', () => {
  const reply: {
    statusCode?: number;
    body?: unknown;
    status: (code: number) => unknown;
    json: (body: unknown) => unknown;
  } = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ headers: { 'x-request-id': 'test-request' } }),
      getResponse: () => reply,
    }),
  };
  new ErrorFilter().catch(new AppError('VALIDATION_ERROR', 400, 'Invalid date'), host as never);
  assert.equal(reply.statusCode, 400);
  assert.deepEqual(reply.body, {
    success: false,
    error: { code: 'VALIDATION_ERROR', message: 'Invalid date' },
    requestId: 'test-request',
  });
});
