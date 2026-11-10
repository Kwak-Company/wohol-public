import { Injectable } from '@nestjs/common';
import { AppError, bad } from '../errors';
import { CASE_SOURCE, CASE_STATUS } from '../cases/case.constants';
import { TxtImportService } from '../imports/import.service';
import { exactObject, koreanToday } from '../validation';
import { ADMIN_KEY_PATTERN, adminKeyHash } from './admin-key';
import { AdminRepository } from './admin.repository';

const STATS_DAYS = 14;
const UUID = /^[0-9a-f-]{36}$/i;

function dayRows(rows: { d: string; n: number }[], today: string) {
  const counts = new Map(rows.map((row) => [row.d, row.n]));
  return Array.from({ length: STATS_DAYS }, (_, index) => {
    const date = new Date(Date.parse(`${today}T00:00:00Z`) - (STATS_DAYS - 1 - index) * 86400000)
      .toISOString()
      .slice(0, 10);
    return { date, count: counts.get(date) ?? 0 };
  });
}

@Injectable()
export class AdminService {
  constructor(
    private readonly repository: AdminRepository,
    private readonly imports: TxtImportService,
  ) {}

  async assertAdmin(userId: string): Promise<void> {
    if (!(await this.repository.isAdmin(userId))) {
      throw new AppError('FORBIDDEN', 403, 'Admin only');
    }
  }

  /** 관리자 API 키를 확인하고 키 ID를 돌려준다. 주인이 관리자가 아니면 403이다. */
  async assertAdminKey(key: string): Promise<string> {
    if (!ADMIN_KEY_PATTERN.test(key)) throw new AppError('UNAUTHENTICATED', 401, 'Invalid API key');
    const owner = await this.repository.apiKeyOwner(adminKeyHash(key));
    if (!owner) throw new AppError('UNAUTHENTICATED', 401, 'Invalid API key');
    if (!owner.isAdmin) throw new AppError('FORBIDDEN', 403, 'Admin only');
    return owner.keyId;
  }

  async stats() {
    const today = koreanToday();
    const raw = await this.repository.stats(today, STATS_DAYS);
    const bucket = (source: string) => {
      const rows = raw.cases.filter((row) => row.source === source);
      const sum = (key: 'n' | 'today' | 'last7d', status?: string) =>
        rows
          .filter((row) => !status || row.status === status)
          .reduce((total, row) => total + row[key], 0);
      return {
        total: sum('n'),
        approved: sum('n', CASE_STATUS.APPROVED),
        pending: sum('n', CASE_STATUS.PENDING),
        today: sum('today'),
        last7d: sum('last7d'),
      };
    };
    return {
      generatedAt: new Date().toISOString(),
      today,
      users: {
        total: raw.users.total,
        deleted: raw.users.deleted,
        today: raw.users.today,
        last7d: raw.users.last7d,
        withGender: raw.users.with_gender,
        withNickname: raw.users.with_nickname,
        byDay: dayRows(raw.usersByDay, today),
      },
      cases: {
        member: bucket(CASE_SOURCE.MEMBER),
        txt: bucket(CASE_SOURCE.TXT),
        memberByDay: dayRows(raw.casesByDay, today),
      },
      feedback: { total: raw.feedback.total, last7d: raw.feedback.last7d },
      recentUsers: raw.recentUsers.map((row) => ({
        nickname: row.nickname,
        gender: row.gender,
        createdAt: new Date(row.created_at).toISOString(),
      })),
      recentCases: raw.recentCases.map((row) => ({
        visaStage: row.visa_stage,
        status: row.status,
        appliedOn: row.applied_on,
        nickname: row.nickname,
        createdAt: new Date(row.created_at).toISOString(),
      })),
      recentFeedback: raw.recentFeedback.map((row) => ({
        message: String(row.message).slice(0, 500),
        nickname: row.nickname,
        createdAt: new Date(row.created_at).toISOString(),
      })),
    };
  }

  private importInput(body: unknown, withBatch: boolean) {
    const value = exactObject(
      body,
      withBatch ? ['room', 'source', 'rows', 'batch'] : ['room', 'source', 'rows', 'since'],
    );
    if (value.since !== undefined && typeof value.since !== 'string')
      throw bad('since', 'YYYY-MM-DD HH:mm required');
    for (const key of ['room', 'source', 'rows'] as const) {
      if (typeof value[key] !== 'string' || !(value[key] as string).length)
        throw bad(key, 'string required');
    }
    const batch = value.batch;
    if (withBatch && (typeof batch !== 'string' || !UUID.test(batch)))
      throw bad('batch', 'uuid required');
    return {
      room: value.room as string,
      source: Buffer.from(value.source as string, 'utf8'),
      rows: Buffer.from(value.rows as string, 'utf8'),
      batch: batch as string,
      since: value.since as string | undefined,
    };
  }

  txtCases() {
    return this.repository.txtCases();
  }

  previewImport(body: unknown) {
    const input = this.importInput(body, false);
    return this.imports.preview(input.room, input.source, input.rows, input.since);
  }

  confirmImport(body: unknown, keyId?: string) {
    const input = this.importInput(body, true);
    return this.imports.confirm(input.room, input.source, input.rows, input.batch, keyId);
  }
}
