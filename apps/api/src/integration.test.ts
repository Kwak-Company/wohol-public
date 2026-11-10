import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes, createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { pool } from './db';
import { disconnectPrisma } from './prisma';
import { AuthService } from './auth/auth.service';
import { AuthController } from './auth/auth.controller';
import { PgAuthRepository } from './auth/auth.repository';
import { UsersRepository } from './users/users.repository';
import { UsersService } from './users/users.service';
import { KakaoClient } from './auth/kakao.client';
import { CasesService } from './cases/cases.service';
import { PgCasesRepository } from './cases/cases.repository';
import { FeedbackService } from './feedback/feedback.service';
import { FeedbackRepository } from './feedback/feedback.repository';
import { StatusController } from './status/status.controller';
import { StatusService } from './status/status.service';
import { PgStatusRepository } from './status/status.repository';
import { daysBetween, koreanToday } from './validation';
import { AdminRepository } from './admin/admin.repository';
import { GuidesController } from './guides/guides.controller';
import { GuidesRepository } from './guides/guides.repository';
import { GuidesService } from './guides/guides.service';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';
import { TxtImportService } from './imports/import.service';
import { PgImportRepository } from './imports/import.repository';
import { CalculatorRecordController } from './second-visa-calculator/calculator-record.controller';
import { CalculatorRecordRepository } from './second-visa-calculator/calculator-record.repository';
import { CalculatorRecordService } from './second-visa-calculator/calculator-record.service';

const day = (offset: number) =>
  new Date(Date.parse(`${koreanToday()}T00:00:00Z`) + offset * 86400000).toISOString().slice(0, 10);
const response = () => {
  const r: any = {};
  r.set = () => r;
  r.status = () => r;
  r.json = (v: any) => {
    r.value = v;
    return r;
  };
  return r;
};
const base = (stage: number, appliedOn: string, status: 'pending' | 'approved' = 'approved') => ({
  visaStage: stage,
  appliedOn,
  medicalWorkPlanned: false,
  status,
  ...(status === 'approved' ? { approvedOn: day(0) } : {}),
});
test('first release database flows', async () => {
  if (!process.env.DATABASE_URL) throw Error('DATABASE_URL test database required');
  process.env.JWT_SECRET = randomBytes(48).toString('base64url');
  process.env.PUBLIC_ORIGIN = 'https://example.test';
  await pool.query(
    'TRUNCATE second_visa_calculator_records,guide_view_daily,guide_comments,admin_api_keys,user_feedback,txt_visa_case_refs,visa_case_events,txt_import_candidates,txt_import_batches,visa_cases,auth_refresh_tokens,user_oauth_accounts,users CASCADE',
  );
  try {
    const users = new UsersService(new UsersRepository());
    const auth = new AuthService(new PgAuthRepository(), new KakaoClient());
    const cases = new CasesService(new PgCasesRepository());
    const feedback = new FeedbackService(new FeedbackRepository());
    const status = new StatusController(new StatusService(new PgStatusRepository()));
    const originalFetch = global.fetch;
    process.env.KAKAO_CLIENT_ID = 'test-client';
    process.env.KAKAO_REDIRECT_URI = 'https://example.test/api/v1/auth/kakao/callback';
    global.fetch = async (input: any, init?: any) => {
      if (String(input).includes('/oauth/token')) {
        assert.equal(new URLSearchParams(init.body).get('code_verifier'), 'pkce-test');
        return new Response(JSON.stringify({ access_token: 'transient' }), { status: 200 });
      }
      assert.equal(init.headers.authorization, 'Bearer transient');
      return new Response(JSON.stringify({ id: 123, kakao_account: { gender: 'female' } }), {
        status: 200,
      });
    };
    const noBirth = { birthYear: null, birthMonth: null, birthDay: null };
    assert.deepEqual(await auth.kakao('code-test', 'pkce-test'), {
      subject: '123',
      gender: 'female',
      ...noBirth,
    });
    global.fetch = originalFetch;
    const user = await users.findOrCreateKakao('person-a', { gender: null, ...noBirth });
    assert.equal(
      (await pool.query('SELECT gender FROM users WHERE id=$1', [user])).rows[0].gender,
      null,
    );
    assert.equal(await users.findOrCreateKakao('person-a', { gender: 'female', ...noBirth }), user);
    assert.equal(
      (await pool.query('SELECT gender FROM users WHERE id=$1', [user])).rows[0].gender,
      'female',
    );
    await users.findOrCreateKakao('person-a', { gender: null, ...noBirth });
    assert.equal(
      (await pool.query('SELECT gender FROM users WHERE id=$1', [user])).rows[0].gender,
      'female',
    );
    await users.findOrCreateKakao('person-a', {
      gender: null,
      birthYear: 1998,
      birthMonth: 3,
      birthDay: 15,
    });
    assert.deepEqual(
      (await pool.query('SELECT birth_year,birth_month,birth_day FROM users WHERE id=$1', [user]))
        .rows[0],
      { birth_year: 1998, birth_month: 3, birth_day: 15 },
    );
    assert.equal((await users.findById(user))?.lives_in_australia, null);
    assert.equal(
      (await users.updateProfile(user, { livesInAustralia: true })).lives_in_australia,
      true,
    );
    assert.equal((await users.findById(user))?.lives_in_australia, true);
    assert.equal(
      (await users.updateProfile(user, { livesInAustralia: false })).lives_in_australia,
      false,
    );
    assert.equal(await users.nicknameAvailable('워홀러123'), true);
    assert.equal(
      (await users.updateProfile(user, { nickname: '워홀러123' })).nickname,
      '워홀러123',
    );
    assert.equal(await users.nicknameAvailable('워홀러123'), false);
    const another = await users.findOrCreateKakao('person-nickname', { gender: null, ...noBirth });
    await assert.rejects(
      users.updateProfile(another, { nickname: '워홀러123' }),
      (e: any) => e.code === 'CONFLICT',
    );
    await assert.rejects(
      cases.create(another, base(1, day(-100))),
      (e: any) => e.code === 'GENDER_REQUIRED',
    );
    assert.equal((await users.updateProfile(another, { gender: 'male' })).gender, 'male');
    await assert.rejects(
      users.updateProfile(user, { nickname: '워홀러456' }),
      (e: any) => e.code === 'CONFLICT',
    );
    await assert.rejects(
      users.updateProfile(user, { birthYear: 2000, birthMonth: 1, birthDay: 1 }),
      (e: any) => e.code === 'CONFLICT',
    );
    await assert.rejects(
      users.updateProfile(another, { birthYear: 2000 }),
      (e: any) => e.code === 'VALIDATION_ERROR',
    );
    const withBirth = await users.updateProfile(another, {
      birthYear: 2000,
      birthMonth: 1,
      birthDay: 1,
    });
    assert.equal(withBirth.birth_year, 2000);
    assert.equal(withBirth.birth_month, 1);
    assert.equal(withBirth.birth_day, 1);
    await assert.rejects(
      users.updateProfile(another, { birthYear: 2001, birthMonth: 2, birthDay: 2 }),
      (e: any) => e.code === 'CONFLICT',
    );
    const sent = await feedback.create(user, { message: '  좋은 사이트네요  ' });
    assert.equal(
      (await pool.query('SELECT message FROM user_feedback WHERE id=$1', [sent.id])).rows[0]
        .message,
      '좋은 사이트네요',
    );
    await assert.rejects(
      feedback.create(user, { message: '' }),
      (e: any) => e.code === 'VALIDATION_ERROR',
    );
    await assert.rejects(
      feedback.create(user, { message: 'x'.repeat(2001) }),
      (e: any) => e.code === 'VALIDATION_ERROR',
    );
    const first = await cases.create(user, base(1, day(-300)));
    assert.equal(
      (await pool.query('SELECT gender FROM visa_cases WHERE id=$1', [first.id])).rows[0].gender,
      'female',
    );
    assert.equal('source' in first, false);
    assert.equal('ownerUserId' in first, false);
    assert.equal(first.jobConfirmed, null);
    const a = await status.status('1', response());
    assert.equal(a.groups[0].approvalSampleCount, 1);
    assert.deepEqual(a.groups[0].todayApprovals, [{ appliedOn: day(-300), count: 1 }]);
    assert.deepEqual(a.groups[1].todayApprovals, []);
    await assert.rejects(
      cases.create(user, base(1, day(-290))),
      (e: any) => e.code === 'CASE_STAGE_ALREADY_EXISTS',
    );
    await assert.rejects(
      cases.create(user, base(2, day(-213))),
      (e: any) => e.code === 'CASE_STAGE_GAP_TOO_SHORT',
    );
    const second = await cases.create(user, base(2, day(-212)));
    await assert.rejects(
      cases.create(user, base(3, day(-34))),
      (e: any) => e.code === 'CASE_STAGE_GAP_TOO_SHORT',
    );
    await cases.create(user, base(3, day(-33)));
    await assert.rejects(
      cases.patch(user, first.id, { version: first.version, appliedOn: day(-299) }),
      (e: any) => e.code === 'CASE_STAGE_GAP_TOO_SHORT',
    );
    await assert.rejects(
      cases.patch(user, second.id, { version: second.version, approvedOn: day(1) }),
      (e: any) => e.code === 'VALIDATION_ERROR',
    );
    const stranger = await users.findOrCreateKakao('person-b', { gender: 'male', ...noBirth });
    await assert.rejects(
      cases.patch(stranger, first.id, { version: first.version, status: 'pending' }),
      (e: any) => e.code === 'NOT_FOUND',
    );
    const waiting = await cases.create(stranger, base(1, day(-140), 'pending'));
    await assert.rejects(
      cases.create(stranger, base(2, day(-50))),
      (e: any) => e.code === 'CASE_PREVIOUS_STAGE_PENDING',
    );
    await pool.query('UPDATE visa_cases SET last_pending_confirmed_on=$1 WHERE id=$2', [
      day(-10),
      waiting.id,
    ]);
    const adjusted = await cases.patch(stranger, waiting.id, {
      version: waiting.version,
      jobConfirmed: true,
    });
    assert.equal(adjusted.lastPendingConfirmedOn, day(-10));
    const confirmed = await cases.patch(stranger, waiting.id, {
      version: adjusted.version,
      status: 'pending',
    });
    assert.equal(confirmed.lastPendingConfirmedOn, day(0));
    const approved = await cases.patch(stranger, waiting.id, {
      version: confirmed.version,
      status: 'approved',
      approvedOn: day(-1),
    });
    assert.equal(approved.approvedOn, day(-1));
    await cases.remove(stranger, waiting.id);
    const after = await status.status('1', response());
    assert.equal(after.groups[0].approvalSampleCount, 1);
    assert.equal((await cases.mine(stranger))[0].deletedAt !== null, true);
    assert.equal(
      (
        await pool.query('SELECT count(*)::int n FROM visa_case_events WHERE case_id=$1', [
          waiting.id,
        ])
      ).rows[0].n,
      5,
    );
    await cases.create(stranger, base(1, day(-140), 'pending'));
    await pool.query(
      "UPDATE visa_cases SET last_pending_confirmed_on=$1 WHERE owner_user_id=$2 AND status='pending'",
      [day(-120), stranger],
    );
    const boundary = await status.status('1', response());
    assert.equal(
      boundary.groups[0].days.find((x: any) => x.appliedOn === day(-140))?.pendingCount,
      1,
    );
    await pool.query(
      "UPDATE visa_cases SET last_pending_confirmed_on=$1 WHERE owner_user_id=$2 AND status='pending'",
      [day(-121), stranger],
    );
    const expired = await status.status('1', response());
    assert.equal(
      expired.groups[0].days.some((x: any) => x.appliedOn === day(-140)),
      false,
    );
    assert.equal(daysBetween(day(-300), day(-212)), 88);
    const res: any = {
      cookies: {},
      cookie(name: string, value: string) {
        this.cookies[name] = value;
        return this;
      },
    };
    await auth.issue(user, res);
    assert.ok(res.cookies.wh_access);
    const claims = jwt.decode(res.cookies.wh_access);
    assert.ok(claims && typeof claims !== 'string');
    assert.equal(claims.exp! - claims.iat!, 1800);
    const token = res.cookies.wh_refresh;
    const oldHash = createHash('sha256').update(token).digest();
    const family = (
      await pool.query('SELECT family_id FROM auth_refresh_tokens WHERE token_hash=$1', [oldHash])
    ).rows[0].family_id;
    const nonce = 'testnonce',
      csrf = `${nonce}.${createHash('sha256').update(`${family}.${nonce}.${process.env.JWT_SECRET}`).digest('base64url')}`;
    const req: any = {
      cookies: { wh_refresh: token, wh_csrf: csrf },
      get: (name: string) =>
        name === 'origin' ? 'https://example.test' : name === 'x-csrf-token' ? csrf : undefined,
    };
    await auth.rotate(req, res);
    await assert.rejects(auth.rotate(req, res), (e: any) => e.code === 'UNAUTHENTICATED');
    assert.equal(
      (
        await pool.query(
          'SELECT count(*)::int n FROM auth_refresh_tokens WHERE family_id=$1 AND revoked_at IS NULL',
          [family],
        )
      ).rows[0].n,
      0,
    );
    const secondSession: any = {
      cookies: {},
      cookie: res.cookie,
      clearCookie() {
        return this;
      },
    };
    await auth.issue(user, secondSession);
    const nextHash = createHash('sha256').update(secondSession.cookies.wh_refresh).digest();
    const nextFamily = (
      await pool.query('SELECT family_id FROM auth_refresh_tokens WHERE token_hash=$1', [nextHash])
    ).rows[0].family_id;
    const nextCsrf = `${nonce}.${createHash('sha256').update(`${nextFamily}.${nonce}.${process.env.JWT_SECRET}`).digest('base64url')}`;
    const logoutReq: any = {
      cookies: { wh_refresh: secondSession.cookies.wh_refresh, wh_csrf: nextCsrf },
      get: (name: string) =>
        name === 'origin' ? 'https://example.test' : name === 'x-csrf-token' ? nextCsrf : undefined,
    };
    await auth.logout(logoutReq, secondSession);
    assert.equal(
      (
        await pool.query(
          'SELECT revoked_at IS NOT NULL AS revoked FROM auth_refresh_tokens WHERE family_id=$1',
          [nextFamily],
        )
      ).rows[0].revoked,
      true,
    );
    const thirdSession: any = { cookies: {}, cookie: res.cookie };
    await auth.issue(user, thirdSession);
    const thirdFamily = (
      await pool.query('SELECT family_id FROM auth_refresh_tokens WHERE token_hash=$1', [
        createHash('sha256').update(thirdSession.cookies.wh_refresh).digest(),
      ])
    ).rows[0].family_id;
    await users.deleteAccount(user);
    assert.ok(
      (await pool.query('SELECT deleted_at FROM users WHERE id=$1', [user])).rows[0].deleted_at,
    );
    assert.equal(await users.nicknameAvailable('워홀러123'), true);
    assert.equal(
      (await users.updateProfile(another, { nickname: '워홀러123' })).nickname,
      '워홀러123',
    );
    await auth.revokeAllSessions(user);
    assert.equal(
      (
        await pool.query(
          'SELECT revoked_at IS NOT NULL AS revoked FROM auth_refresh_tokens WHERE family_id=$1',
          [thirdFamily],
        )
      ).rows[0].revoked,
      true,
    );
    await assert.rejects(
      users.findOrCreateKakao('person-a', { gender: null, ...noBirth }),
      (e: any) => e.code === 'FORBIDDEN',
    );
    await assert.rejects(
      auth.csrf({
        ...logoutReq,
        get: (name: string) =>
          name === 'origin' ? 'https://evil.test' : name === 'x-csrf-token' ? nextCsrf : undefined,
      }),
      (e: any) => e.code === 'FORBIDDEN',
    );
    const failed: any = {
      cookies: {},
      redirect(_status: number, url: string) {
        this.url = url;
        return this;
      },
      clearCookie() {
        return this;
      },
    };
    await new AuthController(auth, users).callback({ cookies: {} } as any, failed, {
      code: 'bad',
      state: 'bad',
    });
    assert.equal(failed.url, 'https://example.test/login?error=kakao');
    const dir = mkdtempSync(join(tmpdir(), 'wh-import-')),
      source = join(dir, 'source.txt'),
      rows = join(dir, 'rows.jsonl');
    writeFileSync(
      source,
      '--------------- 2026년 9월 25일 금요일 ---------------\n[익명] [오전 10:00] 아직 기다려요\n',
    );
    const reviewed = {
      rowId: '1',
      messageRefs: ['line:2'],
      visaStage: 1,
      appliedOn: day(-10),
      medicalWorkPlanned: false,
      status: 'pending',
      lastPendingConfirmedOn: day(0),
      decision: 'new',
      evidenceNote: '날짜 확인',
    };
    writeFileSync(rows, JSON.stringify(reviewed) + '\n');
    const run = (cmd: string, batch?: string) =>
      execFileSync(
        process.execPath,
        [
          join(__dirname, 'import-cli.js'),
          cmd,
          '--room',
          '테스트 방',
          '--source',
          source,
          '--rows',
          rows,
          ...(batch ? ['--batch', batch] : []),
        ],
        { env: process.env, encoding: 'utf8' },
      );
    const preview = JSON.parse(run('preview'));
    assert.equal(preview.counts.new, 1);
    assert.equal(
      (await pool.query("SELECT count(*)::int n FROM visa_cases WHERE source='txt'")).rows[0].n,
      0,
    );
    assert.equal(JSON.parse(run('confirm', preview.batchId)).confirmed, true);
    assert.equal(JSON.parse(run('confirm', preview.batchId)).alreadyConfirmed, true);
    assert.equal(JSON.parse(run('preview')).alreadyConfirmed, true);
    const duplicateRows = join(dir, 'duplicate.jsonl');
    writeFileSync(duplicateRows, JSON.stringify({ ...reviewed, rowId: '9' }) + '\n');
    assert.throws(() =>
      execFileSync(
        process.execPath,
        [
          join(__dirname, 'import-cli.js'),
          'preview',
          '--room',
          '테스트 방',
          '--source',
          source,
          '--rows',
          duplicateRows,
        ],
        { env: process.env, encoding: 'utf8', stdio: 'pipe' },
      ),
    );
    const txt = (await pool.query("SELECT * FROM visa_cases WHERE source='txt'")).rows[0];
    assert.equal(txt.owner_user_id, null);
    writeFileSync(
      source,
      '--------------- 2026년 9월 25일 금요일 ---------------\n[다른 닉네임] [오전 10:00] 아직 기다려요\n[익명] [오후 1:00] 오늘 승인됐어요\n',
    );
    const update = {
      rowId: '2',
      messageRefs: ['line:3'],
      visaStage: 1,
      appliedOn: day(-10),
      medicalWorkPlanned: false,
      status: 'approved',
      approvedOn: day(0),
      decision: 'update',
      targetCaseId: txt.id,
      targetVersion: txt.version,
      evidenceNote: '기존 사례의 승인 보고',
    };
    writeFileSync(
      rows,
      JSON.stringify(update) +
        '\n' +
        JSON.stringify({
          rowId: '3',
          messageRefs: ['line:3'],
          decision: 'hold',
          reason: '다른 사람인지 불분명',
        }) +
        '\n',
    );
    const next = JSON.parse(run('preview'));
    assert.equal(next.newMessageCount, 1);
    assert.equal(next.counts.update, 1);
    assert.equal(next.counts.hold, 1);
    assert.equal(JSON.parse(run('confirm', next.batchId)).updated, 1);
    assert.equal(
      (await pool.query("SELECT count(*)::int n FROM visa_cases WHERE source='txt'")).rows[0].n,
      1,
    );
    assert.equal(
      (await pool.query('SELECT count(*)::int n FROM visa_case_events WHERE case_id=$1', [txt.id]))
        .rows[0].n,
      2,
    );
    const mixed = await status.status('1', response());
    assert.equal(mixed.groups[0].approvalSampleCount, 2);
    const individual = await status.cases(
      { visaStage: '1', medicalWorkPlanned: 'false', appliedOn: day(-10) },
      response(),
    );
    assert.equal(individual.cases.length, 1);
    assert.equal(individual.cases[0].id, txt.id);
    assert.equal('source' in individual.cases[0], false);
    const memberTarget = first.id;
    writeFileSync(
      source,
      '--------------- 2026년 9월 25일 금요일 ---------------\n[다른 닉네임] [오전 10:00] 아직 기다려요\n[익명] [오후 1:00] 오늘 승인됐어요\n[익명] [오후 2:00] 새 사례입니다\n[익명] [오후 2:01] 회원 사례 대상 시험\n',
    );
    writeFileSync(
      rows,
      JSON.stringify({
        rowId: '4',
        messageRefs: ['line:4'],
        visaStage: 1,
        appliedOn: day(-2),
        medicalWorkPlanned: false,
        status: 'approved',
        approvedOn: day(0),
        decision: 'new',
      }) +
        '\n' +
        JSON.stringify({
          ...update,
          rowId: '5',
          messageRefs: ['line:5'],
          targetCaseId: memberTarget,
          targetVersion: first.version,
        }) +
        '\n',
    );
    const invalid = JSON.parse(run('preview'));
    assert.throws(() => run('confirm', invalid.batchId));
    assert.equal(
      (await pool.query("SELECT count(*)::int n FROM visa_cases WHERE source='txt'")).rows[0].n,
      1,
    );
    assert.equal(
      (await pool.query('SELECT status FROM txt_import_batches WHERE id=$1', [invalid.batchId]))
        .rows[0].status,
      'preview',
    );

    // 시각 체크포인트: 앞부분이 잘린 새 내보내기 파일도 마지막 처리 시각 이후만 이어 받는다.
    const room2 = '시각 방';
    const runRoom = (cmd: string, extra: string[] = []) =>
      execFileSync(
        process.execPath,
        [
          join(__dirname, 'import-cli.js'),
          cmd,
          '--room',
          room2,
          '--source',
          source,
          '--rows',
          rows,
          ...extra,
        ],
        { env: process.env, encoding: 'utf8', stdio: 'pipe' },
      );
    const newRow = (rowId: string, ref: string, appliedOffset: number) =>
      JSON.stringify({
        rowId,
        messageRefs: [ref],
        visaStage: 1,
        appliedOn: day(appliedOffset),
        medicalWorkPlanned: false,
        status: 'approved',
        approvedOn: day(0),
        decision: 'new',
      }) + '\n';
    const head = '--------------- 2026년 9월 1일 화요일 ---------------\n';
    writeFileSync(
      source,
      head +
        '[가] [오전 9:00] 처음 메시지\n[나] [오전 9:30] 승인됐어요\n[다] [오전 9:30] 축하해요\n',
    );
    writeFileSync(rows, newRow('t1', 'line:3', -30));
    const t1 = JSON.parse(runRoom('preview'));
    assert.equal(t1.newMessageCount, 3);
    assert.equal(t1.checkpointAfterConfirm, '2026-09-01 09:30');
    runRoom('confirm', ['--batch', t1.batchId]);
    // 앞이 잘리고 같은 분(9:30)의 처리된 두 메시지 뒤에 새 메시지가 붙은 파일
    writeFileSync(
      source,
      head +
        '[나] [오전 9:30] 승인됐어요\n[다] [오전 9:30] 축하해요\n[라] [오전 9:30] 저도 승인\n' +
        '--------------- 2026년 9월 2일 수요일 ---------------\n[마] [오전 8:00] 오늘 승인됐어요\n',
    );
    writeFileSync(rows, newRow('t2', 'line:4', -31) + newRow('t3', 'line:6', -32));
    const t2 = JSON.parse(runRoom('preview'));
    assert.equal(t2.newMessageCount, 2);
    assert.equal(t2.firstNewMessageLine, 4);
    // 체크포인트 이전 줄을 신규로 넣으면 거부한다.
    writeFileSync(rows, newRow('t4', 'line:2', -33));
    assert.throws(() => runRoom('preview'), /before the checkpoint/);
    writeFileSync(rows, newRow('t2', 'line:4', -31) + newRow('t3', 'line:6', -32));
    assert.equal(JSON.parse(runRoom('confirm', ['--batch', t2.batchId])).new, 2);
    // 체크포인트 시각보다 늦게 시작하는 파일은 그 사이가 빠졌으므로 거부한다.
    writeFileSync(
      source,
      '--------------- 2026년 9월 3일 목요일 ---------------\n[바] [오전 8:00] 승인\n',
    );
    writeFileSync(rows, newRow('t5', 'line:2', -34));
    assert.throws(() => runRoom('preview'), /starts after checkpoint/);
    // 시각 체크포인트가 생긴 방에는 since를 쓸 수 없다.
    assert.throws(() => runRoom('preview', ['--since', '2026-09-01 00:00']), /since/);

    // 체크포인트가 없는 기존 배치(접두열 불일치)는 since로 한 번 이어 받는다.
    await pool.query(
      `UPDATE txt_import_batches SET checkpoint_message_at=NULL,checkpoint_minute_count=NULL,checkpoint_minute_sha256=NULL WHERE source_room_key='테스트 방'`,
    );
    writeFileSync(
      source,
      '--------------- 2026년 9월 26일 토요일 ---------------\n[익명] [오전 9:00] 이전 대화\n[익명] [오전 10:00] 승인됐어요\n',
    );
    writeFileSync(rows, newRow('s1', 'line:3', -40));
    const legacy = ['--room', '테스트 방', '--source', source, '--rows', rows];
    const cli = (cmd: string, extra: string[]) =>
      execFileSync(process.execPath, [join(__dirname, 'import-cli.js'), cmd, ...legacy, ...extra], {
        env: process.env,
        encoding: 'utf8',
        stdio: 'pipe',
      });
    assert.throws(() => cli('preview', []), /prefix changed/);
    const s1 = JSON.parse(cli('preview', ['--since', '2026-09-26 10:00']));
    assert.equal(s1.newMessageCount, 1);
    assert.equal(JSON.parse(cli('confirm', ['--batch', s1.batchId])).new, 1);
    const listed = await new AdminRepository().txtCases();
    const txtTotal = (
      await pool.query(
        "SELECT count(*)::int n FROM visa_cases WHERE source='txt' AND deleted_at IS NULL",
      )
    ).rows[0].n;
    assert.equal(listed.length, txtTotal);
    const updatedCase = listed.find((row) => row.id === txt.id)!;
    assert.equal(updatedCase.version, 2);
    assert.equal(updatedCase.status, 'approved');
    assert.match(updatedCase.appliedOn, /^\d{4}-\d{2}-\d{2}$/);

    {
      // 가이드 조회수(ADR-015): 같은 날 같은 방문자는 1번, 로봇은 0번, 잘못된 slug는 400.
      const guides = new GuidesService(new GuidesRepository());
      const guideController = new GuidesController(auth, guides);
      const browser = 'Mozilla/5.0 (iPhone) Safari/605';
      const viewRequest = (cookies: Record<string, string>, ua?: string) =>
        ({ cookies, get: (name: string) => (name === 'user-agent' ? ua : undefined) }) as any;
      const viewResponse = () => {
        const r: any = { cookies: {} as Record<string, string> };
        r.cookie = (name: string, value: string) => {
          r.cookies[name] = value;
          return r;
        };
        r.set = () => r;
        r.status = (code: number) => {
          r.code = code;
          return r;
        };
        r.end = () => r;
        return r;
      };
      const firstView = viewResponse();
      await guideController.recordView(viewRequest({}, browser), firstView, 'sample-guide');
      assert.equal(firstView.code, 204);
      const visitor = firstView.cookies.wohol_vid;
      assert.match(visitor, /^[A-Za-z0-9_-]{43}$/);
      const repeat = viewResponse();
      await guideController.recordView(
        viewRequest({ wohol_vid: visitor }, browser),
        repeat,
        'sample-guide',
      );
      assert.equal(repeat.cookies.wohol_vid, undefined);
      await guideController.recordView(viewRequest({}, browser), viewResponse(), 'sample-guide');
      await guideController.recordView(
        viewRequest({}, 'Googlebot/2.1'),
        viewResponse(),
        'sample-guide',
      );
      await guideController.recordView(viewRequest({}, undefined), viewResponse(), 'sample-guide');
      assert.deepEqual(await guides.viewCounts('sample-guide,other-guide'), {
        counts: { 'sample-guide': 2, 'other-guide': 0 },
      });
      await assert.rejects(
        guideController.recordView(viewRequest({}, browser), viewResponse(), '../etc'),
        /invalid guide slug/,
      );
      await assert.rejects(guides.viewCounts('Bad_Slug'), /invalid guide slug/);
      const storedKey = (await pool.query('SELECT visitor_key FROM guide_view_daily LIMIT 1'))
        .rows[0].visitor_key as Buffer;
      assert.notEqual(storedKey.toString('base64url'), visitor);

      // 가이드 댓글: 닉네임 필요, 길이 제한, 본인만 삭제, 숨김·탈퇴 시 본문 비공개.
      const [writer, other, admin, noNick] = (
        await pool.query(
          `INSERT INTO users (nickname, is_admin) VALUES ('글쓴이', false), ('다른이', false), ('운영자', true), (NULL, false)
           RETURNING id`,
        )
      ).rows.map((row) => row.id as string);
      await assert.rejects(
        guides.createComment('sample-guide', noNick, { body: '안녕' }),
        (e: any) => {
          assert.equal(e.getStatus(), 409);
          return true;
        },
      );
      await assert.rejects(
        guides.createComment('sample-guide', writer, { body: 'x'.repeat(1001) }),
        /max 1000/,
      );
      await assert.rejects(
        guides.createComment('sample-guide', writer, { body: '   ' }),
        /required/,
      );
      await assert.rejects(
        guides.createComment('sample-guide', writer, { body: 'a', extra: 1 }),
        /unknown field/,
      );
      const mineComment = await guides.createComment('sample-guide', writer, {
        body: '  첫 댓글\r\n둘째 줄  ',
      });
      assert.equal(mineComment.body, '첫 댓글\n둘째 줄');
      assert.equal(mineComment.nickname, '글쓴이');
      assert.equal(mineComment.mine, true);
      const otherComment = await guides.createComment('sample-guide', other, {
        body: '<b>태그</b>',
      });
      const third = await guides.createComment('sample-guide', other, { body: '지울 댓글' });
      await assert.rejects(guides.deleteComment('sample-guide', third.id, writer), (e: any) => {
        assert.equal(e.getStatus(), 403);
        return true;
      });
      await guides.deleteComment('sample-guide', third.id, other);
      await assert.rejects(guides.deleteComment('sample-guide', third.id, other), (e: any) => {
        assert.equal(e.getStatus(), 404);
        return true;
      });
      await guides.setHidden(otherComment.id, admin, { hidden: true });
      let listedComments = await guides.comments('sample-guide', writer);
      assert.equal(listedComments.total, 2);
      assert.deepEqual(
        listedComments.comments.map((c) => [c.state, c.body, c.mine]),
        [
          ['visible', '첫 댓글\n둘째 줄', true],
          ['hidden', null, false],
        ],
      );
      assert.equal((await guides.comments('sample-guide', null)).comments[0].mine, false);
      assert.equal((await guides.comments('other-guide', null)).total, 0);
      await guides.setHidden(otherComment.id, admin, { hidden: false });
      assert.equal((await guides.comments('sample-guide', null)).comments[1].body, '<b>태그</b>');
      await pool.query('UPDATE users SET deleted_at = now() WHERE id = $1', [writer]);
      listedComments = await guides.comments('sample-guide', writer);
      assert.deepEqual(
        [
          listedComments.comments[0].state,
          listedComments.comments[0].body,
          listedComments.comments[0].nickname,
        ],
        ['withdrawn', null, null],
      );
      const recent = await guides.recentComments();
      assert.equal(recent.comments.length, 2);
      assert.equal(recent.comments[0].guideSlug, 'sample-guide');
      await assert.rejects(guides.setHidden('not-a-uuid', admin, { hidden: true }), /invalid id/);
    }
    {
      // 세컨 비자 계산기 회원 기록(PRD-second-visa-calculator F5): 본인 기록만, CSRF, 버전 충돌, 탈퇴 시 삭제.
      const calculator = new CalculatorRecordController(
        auth,
        new CalculatorRecordService(new CalculatorRecordRepository()),
      );
      const status = (code: number) => (e: any) => e.getStatus() === code;
      const session = async (userId: string, withCsrf = true) => {
        const issued: any = {
          cookies: {},
          cookie(name: string, value: string) {
            this.cookies[name] = value;
            return this;
          },
        };
        await auth.issue(userId, issued);
        const sid = (jwt.decode(issued.cookies.wh_access) as { sid: string }).sid;
        const csrf = auth.csrfToken(sid);
        return {
          cookies: { wh_access: issued.cookies.wh_access, wh_csrf: csrf },
          get: (name: string) =>
            name === 'origin'
              ? 'https://example.test'
              : name === 'x-csrf-token' && withCsrf
                ? csrf
                : undefined,
        } as any;
      };
      const noContent = () => {
        const r: any = {};
        r.set = () => r;
        r.status = (code: number) => {
          r.code = code;
          return r;
        };
        r.end = () => r;
        return r;
      };
      const period = (overrides: Record<string, unknown> = {}) => ({
        postcode: '4350',
        industry: 'plant',
        startDate: '2026-01-05',
        endDate: '2026-04-05',
        daysMode: 'fullTime',
        unpaidDaysOff: 0,
        daysWorked: null,
        fullTimeDaysPerWeek: 5,
        payMethod: 'payslip',
        ...overrides,
      });
      const input = (overrides: Record<string, unknown> = {}) => ({
        target: 'second',
        visaExpiry: '2027-01-10',
        periods: [period()],
        ...overrides,
      });
      const write = (version: number | null, value: unknown = input()) => ({
        formatVersion: 1,
        input: value,
        version,
      });

      const owner = await users.findOrCreateKakao('calculator-owner', { gender: null, ...noBirth });
      const stranger = await users.findOrCreateKakao('calculator-stranger', {
        gender: null,
        ...noBirth,
      });
      const ownerReq = await session(owner);
      const strangerReq = await session(stranger);
      const anonymous: any = { cookies: {}, get: () => undefined };

      // 비로그인 401
      await assert.rejects(calculator.mine(anonymous, response()), status(401));
      await assert.rejects(calculator.save(anonymous, response(), write(null)), status(401));
      await assert.rejects(calculator.remove(anonymous, noContent()), status(401));
      // CSRF 헤더 없이 쓰기 403
      await assert.rejects(
        calculator.save(await session(owner, false), response(), write(null)),
        status(403),
      );

      // 없으면 null
      assert.deepEqual(await calculator.mine(ownerReq, response()), { record: null });
      // 저장 후 조회
      const created = (await calculator.save(ownerReq, response(), write(null))).record!;
      assert.equal(created.version, 1);
      assert.equal(created.formatVersion, 1);
      assert.deepEqual(created.input, input());
      assert.deepEqual((await calculator.mine(ownerReq, response())).record, created);
      // 이미 있는데 새로 만들기 → 충돌
      await assert.rejects(calculator.save(ownerReq, response(), write(null)), status(409));

      // 덮어쓰기: 버전이 오른다. 결과 필드는 받지 않는다.
      const manual = input({
        target: 'third',
        visaExpiry: null,
        periods: [
          period({ daysMode: 'manual', daysWorked: 40, unpaidDaysOff: null }),
          period({ postcode: '', startDate: null, endDate: null, industry: 'unknown' }),
        ],
      });
      const updated = (await calculator.save(ownerReq, response(), write(1, manual))).record!;
      assert.equal(updated.version, 2);
      assert.deepEqual(updated.input, manual);
      assert.equal(updated.createdAt, created.createdAt);
      // 오래된 버전으로 저장 → 충돌, 기록은 그대로
      await assert.rejects(calculator.save(ownerReq, response(), write(1)), status(409));
      assert.deepEqual((await calculator.mine(ownerReq, response())).record, updated);

      // 다른 회원은 남의 기록을 보거나 덮거나 지울 수 없다(항상 본인 기록만 다룬다).
      assert.deepEqual(await calculator.mine(strangerReq, response()), { record: null });
      await assert.rejects(calculator.save(strangerReq, response(), write(2)), status(409));
      await calculator.remove(strangerReq, noContent());
      assert.equal((await calculator.mine(ownerReq, response())).record?.version, 2);

      // 잘못된 입력 400
      const invalid: unknown[] = [
        null,
        [],
        { ...write(2), extra: true },
        { formatVersion: 1, input: input() },
        // write(2, undefined)는 기본값(정상 입력)이 채워지므로 input을 아예 빼서 보낸다.
        { formatVersion: 1, version: 2 },
        { ...write(2), formatVersion: 2 },
        write(0),
        write(2, { ...input(), result: 'met' }),
        write(2, input({ target: 'first' })),
        write(2, input({ visaExpiry: '2027-02-30' })),
        write(2, input({ visaExpiry: '27-01-10' })),
        write(2, input({ periods: [] })),
        write(2, input({ periods: Array.from({ length: 31 }, () => period()) })),
        write(2, input({ periods: 'none' })),
        write(2, input({ periods: [period({ postcode: '435' })] })),
        write(2, input({ periods: [period({ postcode: 4350 })] })),
        write(2, input({ periods: [period({ industry: 'winery' })] })),
        write(2, input({ periods: [period({ startDate: '2026/01/05' })] })),
        write(2, input({ periods: [period({ daysMode: 'hours' })] })),
        write(2, input({ periods: [period({ daysWorked: -1 })] })),
        write(2, input({ periods: [period({ daysWorked: 1.5 })] })),
        write(2, input({ periods: [period({ unpaidDaysOff: 10000 })] })),
        write(2, input({ periods: [period({ fullTimeDaysPerWeek: 0 })] })),
        write(2, input({ periods: [period({ fullTimeDaysPerWeek: 8 })] })),
        write(2, input({ periods: [period({ payMethod: 'crypto' })] })),
        write(2, input({ periods: [{ ...period(), hours: 8 }] })),
        write(2, input({ periods: [{ ...period(), payMethod: undefined }] })),
      ];
      for (const body of invalid) {
        await assert.rejects(
          calculator.save(ownerReq, response(), body),
          status(400),
          JSON.stringify(body),
        );
      }
      // 본문 크기 상한 413
      await assert.rejects(
        calculator.save(ownerReq, response(), {
          ...write(2),
          input: input({ periods: [{ ...period(), postcode: 'x'.repeat(20_000) }] }),
        }),
        status(413),
      );
      assert.equal((await calculator.mine(ownerReq, response())).record?.version, 2);

      // 삭제 → 204, 이후 비어 있음. 다시 만들 수 있고, 없는 기록 삭제도 204.
      const removed = noContent();
      await calculator.remove(ownerReq, removed);
      assert.equal(removed.code, 204);
      assert.deepEqual(await calculator.mine(ownerReq, response()), { record: null });
      await assert.rejects(calculator.save(ownerReq, response(), write(2)), status(409));
      const recreated = noContent();
      await calculator.remove(ownerReq, recreated);
      assert.equal(recreated.code, 204);
      assert.equal((await calculator.save(ownerReq, response(), write(null))).record?.version, 1);

      // 탈퇴하면 기록도 지워지고, 남은 액세스 토큰으로 다시 만들 수 없다.
      assert.equal(
        (await calculator.save(strangerReq, response(), write(null))).record?.version,
        1,
      );
      await users.deleteAccount(owner);
      const remaining = await pool.query(
        'SELECT user_id FROM second_visa_calculator_records ORDER BY user_id',
      );
      assert.deepEqual(
        remaining.rows.map((row) => row.user_id),
        [stranger],
      );
      await assert.rejects(calculator.save(ownerReq, response(), write(null)), status(401));
      assert.deepEqual(await calculator.mine(ownerReq, response()), { record: null });
      // 회원 행이 실제로 삭제되면 외래 키가 기록을 함께 지운다.
      await pool.query('DELETE FROM user_oauth_accounts WHERE user_id=$1', [stranger]);
      await pool.query('DELETE FROM auth_refresh_tokens WHERE user_id=$1', [stranger]);
      await pool.query('DELETE FROM users WHERE id=$1', [stranger]);
      assert.equal(
        (await pool.query('SELECT count(*)::int n FROM second_visa_calculator_records')).rows[0].n,
        0,
      );
    }
    // 관리자 API 키(ADR-014): 발급은 DB CLI로만, 키 요청은 CSRF 없이, 폐기·권한 해제·탈퇴 즉시 거부.
    const admin = new AdminController(
      auth,
      new AdminService(new AdminRepository(), new TxtImportService(new PgImportRepository())),
      new GuidesService(new GuidesRepository()),
    );
    const keyCli = (...cliArgs: string[]) =>
      execFileSync(process.execPath, [join(__dirname, 'admin-key-cli.js'), ...cliArgs], {
        env: process.env,
        encoding: 'utf8',
        stdio: 'pipe',
      });
    const ownerId = await users.findOrCreateKakao('admin-key-owner', { gender: null, ...noBirth });
    assert.throws(() => keyCli('issue', '--user', ownerId, '--name', '테스트'), /관리자/);
    await pool.query('UPDATE users SET is_admin=true WHERE id=$1', [ownerId]);
    const issued = keyCli('issue', '--user', ownerId, '--name', '테스트').trim().split('\n');
    const adminKey = issued[issued.length - 1];
    assert.match(adminKey, /^whk_[A-Za-z0-9_-]{43}$/);
    const stored = (
      await pool.query('SELECT id, key_hash, key_prefix FROM admin_api_keys WHERE user_id=$1', [
        ownerId,
      ])
    ).rows[0];
    assert.equal(
      Buffer.compare(stored.key_hash, createHash('sha256').update(adminKey).digest()),
      0,
    );
    assert.equal(stored.key_prefix, adminKey.slice(0, 12));
    const keyReq = (header: string | undefined): any => ({
      cookies: {},
      get: (name: string) => (name === 'authorization' ? header : undefined),
    });
    const keyStats: any = await admin.stats(keyReq(`Bearer ${adminKey}`), response());
    assert.equal(typeof keyStats.users.total, 'number');
    assert.ok(
      (await pool.query('SELECT last_used_at FROM admin_api_keys WHERE id=$1', [stored.id])).rows[0]
        .last_used_at,
    );
    // 키 요청은 CSRF 없이 쓰기 경로에 도달한다(본문 검증 오류가 나야 한다).
    await assert.rejects(
      admin.previewImport(keyReq(`Bearer ${adminKey}`), response(), {}),
      (e: any) => e.code === 'VALIDATION_ERROR',
    );
    const unauthenticated = (e: any) => e.code === 'UNAUTHENTICATED';
    await assert.rejects(
      admin.stats(keyReq(`Bearer whk_${'x'.repeat(43)}`), response()),
      unauthenticated,
    );
    await assert.rejects(admin.stats(keyReq('Basic abc'), response()), unauthenticated);
    await assert.rejects(admin.stats(keyReq(undefined), response()), unauthenticated);
    await pool.query('UPDATE users SET is_admin=false WHERE id=$1', [ownerId]);
    await assert.rejects(
      admin.stats(keyReq(`Bearer ${adminKey}`), response()),
      (e: any) => e.code === 'FORBIDDEN',
    );
    await pool.query('UPDATE users SET is_admin=true WHERE id=$1', [ownerId]);
    assert.match(keyCli('revoke', '--id', stored.id), /폐기했습니다/);
    await assert.rejects(admin.stats(keyReq(`Bearer ${adminKey}`), response()), unauthenticated);
    const secondIssued = keyCli('issue', '--user', ownerId, '--name', '두번째').trim().split('\n');
    const secondKey = secondIssued[secondIssued.length - 1];
    await admin.stats(keyReq(`Bearer ${secondKey}`), response());
    const secondId = (await pool.query("SELECT id FROM admin_api_keys WHERE name='두번째'")).rows[0]
      .id as string;

    // 키로 확정한 배치에는 키 ID가 남고, 시각 기준 롤백으로 그 이후 주입을 통째로 되돌린다.
    const rollbackFrom = (await pool.query('SELECT now() AS t')).rows[0].t as Date;
    const before = (await pool.query('SELECT * FROM visa_cases WHERE id=$1', [txt.id])).rows[0];
    const keyBody = {
      room: '키 방',
      source:
        '--------------- 2026년 10월 1일 목요일 ---------------\n[가] [오전 9:00] 승인\n[나] [오전 9:10] 승인 소식\n',
      rows:
        newRow('k1', 'line:2', -50) +
        JSON.stringify({
          ...update,
          rowId: 'k2',
          messageRefs: ['line:3'],
          targetVersion: before.version,
        }) +
        '\n',
    };
    const keyPreview: any = await admin.previewImport(
      keyReq(`Bearer ${secondKey}`),
      response(),
      keyBody,
    );
    const keyConfirm: any = await admin.confirmImport(keyReq(`Bearer ${secondKey}`), response(), {
      ...keyBody,
      batch: keyPreview.batchId,
    });
    assert.equal(keyConfirm.new, 1);
    assert.equal(keyConfirm.updated, 1);
    assert.equal(
      (
        await pool.query('SELECT confirmed_by_key_id FROM txt_import_batches WHERE id=$1', [
          keyPreview.batchId,
        ])
      ).rows[0].confirmed_by_key_id,
      secondId,
    );
    const rollbackCli = (...cliArgs: string[]) =>
      execFileSync(process.execPath, [join(__dirname, 'txt-rollback-cli.js'), ...cliArgs], {
        env: process.env,
        encoding: 'utf8',
        stdio: 'pipe',
      });
    assert.throws(() => rollbackCli('--since', '2026-12-04T09:00:00'), /시간대/);
    const txtCount = async () =>
      (await pool.query("SELECT count(*)::int n FROM visa_cases WHERE source='txt'")).rows[0].n;
    const countBefore = await txtCount();
    const dry = rollbackCli('--since', rollbackFrom.toISOString());
    assert.match(dry, /미리보기\(변경 없음\): 배치 1개, 사례 삭제 1건, 사례 복원 1건/);
    assert.match(dry, new RegExp(secondId));
    assert.equal(await txtCount(), countBefore);
    assert.match(rollbackCli('--since', rollbackFrom.toISOString(), '--apply'), /되돌렸습니다/);
    assert.equal(await txtCount(), countBefore - 1);
    const restored = (await pool.query('SELECT * FROM visa_cases WHERE id=$1', [txt.id])).rows[0];
    assert.deepEqual(restored, before);
    for (const table of ['txt_import_batches', 'txt_import_candidates']) {
      const column = table === 'txt_import_batches' ? 'id' : 'batch_id';
      assert.equal(
        (
          await pool.query(`SELECT count(*)::int n FROM ${table} WHERE ${column}=$1`, [
            keyPreview.batchId,
          ])
        ).rows[0].n,
        0,
      );
    }
    // 되돌린 뒤에는 같은 방을 처음부터 다시 넣을 수 있다.
    const again: any = await admin.previewImport(
      keyReq(`Bearer ${secondKey}`),
      response(),
      keyBody,
    );
    assert.notEqual(again.batchId, keyPreview.batchId);
    assert.match(
      rollbackCli('--since', rollbackFrom.toISOString(), '--apply'),
      /배치 1개, 사례 삭제 0건/,
    );
    await pool.query('UPDATE users SET deleted_at=now() WHERE id=$1', [ownerId]);
    await assert.rejects(admin.stats(keyReq(`Bearer ${secondKey}`), response()), unauthenticated);
  } finally {
    await disconnectPrisma();
    await pool.end();
  }
});
