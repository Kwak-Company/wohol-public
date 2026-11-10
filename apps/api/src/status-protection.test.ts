import 'reflect-metadata';
import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { Module } from '@nestjs/common';
import { APP_GUARD, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { API_PREFIX, API_URLS } from '@whol/contracts';
import { ErrorFilter } from './errors';
import { isInternalAddress, RateLimitGuard } from './rate-limit';
import { CasesService } from './cases/cases.service';
import { PgCasesRepository } from './cases/cases.repository';
import { PublicStatusCache } from './status/status.cache';
import { StatusController } from './status/status.controller';
import { PgStatusRepository } from './status/status.repository';
import { StatusService } from './status/status.service';

function fakeStatusRepository() {
  const calls = { status: 0, cases: 0 };
  const repository = {
    groupedDays: async () => {
      calls.status += 1;
      return [];
    },
    summaries: async () => [],
    todayApprovals: async () => [],
    cases: async () => {
      calls.cases += 1;
      return [];
    },
  } as unknown as PgStatusRepository;
  return { repository, calls };
}

const casesQuery = '?visaStage=1&medicalWorkPlanned=false&appliedOn=2026-08-01';

test('internal address detection covers Docker networks and loopback only', () => {
  for (const ip of [
    '172.18.0.4',
    '::ffff:172.18.0.4',
    '10.0.1.2',
    '192.168.0.9',
    '127.0.0.1',
    '::1',
    'fd12::1',
  ])
    assert.equal(isInternalAddress(ip), true, ip);
  for (const ip of [
    '203.0.113.5',
    '::ffff:211.234.10.1',
    '172.32.0.1',
    '2001:db8::1',
    '',
    undefined,
  ])
    assert.equal(isInternalAddress(ip), false, String(ip));
});

test('public status limits external IPs but never the web server on the internal network', async (t) => {
  const { repository } = fakeStatusRepository();
  @Module({
    controllers: [StatusController],
    providers: [
      { provide: StatusService, useValue: new StatusService(repository) },
      { provide: APP_GUARD, useClass: RateLimitGuard },
    ],
  })
  class TestModule {}

  const app = await NestFactory.create<NestExpressApplication>(TestModule, { logger: false });
  // 운영과 같은 설정: Caddy 한 홉만 신뢰한다(main.ts).
  app.set('trust proxy', 1);
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalFilters(new ErrorFilter());
  await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const origin = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  // Caddy를 거친 외부 요청은 X-Forwarded-For에 실제 접속자 주소가 붙는다.
  const external = (path: string, ip: string) =>
    fetch(`${origin}${path}`, { headers: { 'X-Forwarded-For': ip } });

  for (let i = 0; i < 60; i += 1)
    assert.equal(
      (await external(`${API_URLS.status.cases}${casesQuery}`, '203.0.113.5')).status,
      200,
    );
  const limited = await external(`${API_URLS.status.cases}${casesQuery}`, '203.0.113.5');
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) > 0);
  assert.equal((await limited.json()).error.code, 'RATE_LIMITED');
  // 다른 접속자는 영향받지 않는다.
  assert.equal(
    (await external(`${API_URLS.status.cases}${casesQuery}`, '198.51.100.7')).status,
    200,
  );

  for (let i = 0; i < 30; i += 1)
    assert.equal(
      (await external(`${API_URLS.status.root}?visaStage=1`, '203.0.113.9')).status,
      200,
    );
  assert.equal((await external(`${API_URLS.status.root}?visaStage=1`, '203.0.113.9')).status, 429);

  // 웹 서버의 서버 렌더링 호출: Caddy를 거치지 않아 X-Forwarded-For가 없고 내부 주소로 보인다.
  for (let i = 0; i < 200; i += 1) {
    const response = await fetch(`${origin}${API_URLS.status.root}?visaStage=1`);
    assert.equal(response.status, 200);
  }
});

test('status cache serves repeated reads from memory and refreshes after invalidate', async () => {
  const { repository, calls } = fakeStatusRepository();
  const cache = new PublicStatusCache();
  const service = new StatusService(repository, cache);
  const query = { visaStage: '1', medicalWorkPlanned: 'false' as const, appliedOn: '2026-08-01' };

  await Promise.all([service.status('1'), service.status('1'), service.status('1')]);
  await service.cases(query);
  await service.cases(query);
  assert.deepEqual(calls, { status: 1, cases: 1 });

  await service.status('2');
  assert.equal(calls.status, 2, 'different stage is a different key');

  cache.invalidate();
  await service.status('1');
  await service.cases(query);
  assert.deepEqual(calls, { status: 3, cases: 2 });
});

test('status cache expires after its TTL and does not keep failures', async () => {
  const cache = new PublicStatusCache(20);
  let loads = 0;
  const load = async () => (loads += 1);
  assert.equal(await cache.get('k', load), 1);
  assert.equal(await cache.get('k', load), 1);
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(await cache.get('k', load), 2);

  await assert.rejects(cache.get('broken', async () => Promise.reject(Error('db down'))));
  assert.equal(await cache.get('broken', async () => 'ok'), 'ok');
});

test('member case write clears the public status cache after it commits', async () => {
  const { repository, calls } = fakeStatusRepository();
  const cache = new PublicStatusCache();
  const status = new StatusService(repository, cache);
  const casesRepository = {
    forOwner: async (_userId: string, work: (tx: unknown) => Promise<unknown>) =>
      work({
        findAny: async () => ({ id: 'case', deleted_at: null }),
        withdraw: async () => ({ id: 'case' }),
        recordEvent: async () => undefined,
      }),
  } as unknown as PgCasesRepository;
  const cases = new CasesService(casesRepository, cache);

  await status.status('1');
  await status.status('1');
  assert.equal(calls.status, 1);
  await cases.remove('user', 'case');
  await status.status('1');
  assert.equal(calls.status, 2, 'withdrawal is reflected immediately');
});
