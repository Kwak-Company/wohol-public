import { Injectable, Optional } from '@nestjs/common';
import { bad } from '../errors';
import { dateValue, koreanToday, stageValue } from '../validation';
import { PublicStatusCache } from './status.cache';
import { PgStatusRepository } from './status.repository';
import { StatusResponseDto, PublicCasesResponseDto } from './dto/status.response.dto';
import { PublicCasesQueryDto } from './dto/status.request.dto';

const calendarDate = (value: unknown): string | null =>
  value == null ? null : value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
const requiredDate = (value: unknown): string => {
  const date = calendarDate(value);
  if (!date) throw Error('Expected non-null database date');
  return date;
};

type GenderCounts = { male: number; female: number; unknown: number };
const sumGender = (items: GenderCounts[]): GenderCounts =>
  items.reduce(
    (total, item) => ({
      male: total.male + item.male,
      female: total.female + item.female,
      unknown: total.unknown + item.unknown,
    }),
    { male: 0, female: 0, unknown: 0 },
  );

function stage(value: unknown): number {
  return stageValue(value === undefined ? 1 : Number(value));
}

@Injectable()
export class StatusService {
  constructor(
    private readonly repository: PgStatusRepository,
    // 캐시 없이 만들면(테스트·CLI) 매번 DB를 조회한다.
    @Optional() private readonly cache?: PublicStatusCache,
  ) {}

  private cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    return this.cache ? this.cache.get(key, load) : load();
  }

  async status(queryStage: unknown): Promise<StatusResponseDto> {
    const visaStage = stage(queryStage),
      asOfDate = koreanToday();
    // 한국 날짜가 바뀌면 120일 유효 대기와 오늘 승인이 달라지므로 날짜를 키에 넣는다.
    return this.cached(`status:${visaStage}:${asOfDate}`, () =>
      this.buildStatus(visaStage, asOfDate),
    );
  }

  private async buildStatus(visaStage: number, asOfDate: string): Promise<StatusResponseDto> {
    const [rows, summaries, todayRows] = await Promise.all([
      this.repository.groupedDays(visaStage, asOfDate),
      this.repository.summaries(visaStage, asOfDate),
      this.repository.todayApprovals(visaStage, asOfDate),
    ]);
    const groups = [false, true].map((medicalWorkPlanned) => {
      const days = rows
        .filter((row) => row.medical_work_planned === medicalWorkPlanned)
        .map((row) => ({
          appliedOn: requiredDate(row.applied_on),
          approvedCount: row.approved_count,
          pendingCount: row.pending_count,
          latestApprovedOn: calendarDate(row.latest_approved_on),
          approvedGender: {
            male: row.approved_male,
            female: row.approved_female,
            unknown: row.approved_unknown,
          },
          pendingGender: {
            male: row.pending_male,
            female: row.pending_female,
            unknown: row.pending_unknown,
          },
        }));
      const summary = summaries.find((row) => row.medical_work_planned === medicalWorkPlanned);
      const latestApprovedAppliedOn = calendarDate(summary?.latest_approved_applied_on);
      return {
        medicalWorkPlanned,
        latestApprovedAppliedOn,
        latestApprovedOn:
          days.find((day) => day.appliedOn === latestApprovedAppliedOn)?.latestApprovedOn ?? null,
        averageApprovalDays:
          summary?.average_approval_days == null ? null : Number(summary.average_approval_days),
        approvalSampleCount: summary?.approval_sample_count ?? 0,
        approvedGender: sumGender(days.map((day) => day.approvedGender)),
        pendingGender: sumGender(days.map((day) => day.pendingGender)),
        todayApprovals: todayRows
          .filter((row) => row.medical_work_planned === medicalWorkPlanned)
          .map((row) => ({ appliedOn: requiredDate(row.applied_on), count: row.approved_count })),
        days,
      };
    });
    return {
      asOfDate,
      visaStage,
      groups,
      notice:
        '승인·대기 건수는 사이트에 등록된 사례만 집계합니다. 실제 전체 신청자 현황을 뜻하지 않습니다.',
    };
  }

  async cases(query: PublicCasesQueryDto): Promise<PublicCasesResponseDto> {
    const visaStage = stage(query.visaStage),
      asOfDate = koreanToday();
    if (query.medicalWorkPlanned !== 'true' && query.medicalWorkPlanned !== 'false') {
      throw bad('medicalWorkPlanned', 'true or false required');
    }
    const medical = query.medicalWorkPlanned === 'true';
    const appliedOn = dateValue(query.appliedOn, 'appliedOn');
    const limit = query.limit === undefined ? 20 : Number(query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
      throw bad('limit', '1 to 100 required');

    let afterStatus = '',
      afterId = '00000000-0000-0000-0000-000000000000';
    if (query.cursor) {
      try {
        const cursor = JSON.parse(Buffer.from(String(query.cursor), 'base64url').toString());
        if (
          cursor.asOfDate !== asOfDate ||
          cursor.visaStage !== visaStage ||
          cursor.medical !== medical ||
          cursor.appliedOn !== appliedOn
        )
          throw Error();
        afterStatus = cursor.status;
        afterId = cursor.id;
      } catch {
        throw bad('cursor', 'invalid cursor');
      }
    }
    const result = await this.cached(
      `cases:${visaStage}:${asOfDate}:${medical}:${appliedOn}:${afterStatus}:${afterId}:${limit}`,
      () =>
        this.repository.cases({
          stage: visaStage,
          asOfDate,
          medical,
          appliedOn,
          afterStatus,
          afterId,
          limit,
        }),
    );
    const rows = result.slice(0, limit),
      last = rows.at(-1);
    const nextCursor =
      result.length > limit && last
        ? Buffer.from(
            JSON.stringify({
              asOfDate,
              visaStage,
              medical,
              appliedOn,
              status: last.status,
              id: last.id,
            }),
          ).toString('base64url')
        : null;
    return {
      asOfDate,
      cases: rows.map((row) => ({
        id: row.id,
        status: row.status,
        gender: row.gender ?? null,
        appliedOn: requiredDate(row.applied_on),
        approvedOn: calendarDate(row.approved_on),
        lastPendingConfirmedOn: calendarDate(row.last_pending_confirmed_on),
      })),
      nextCursor,
    };
  }
}
