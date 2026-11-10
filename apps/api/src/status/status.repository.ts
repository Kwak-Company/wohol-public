import { Injectable } from '@nestjs/common';
import { pool } from '../db';
import { CASE_SOURCE, CASE_STATUS } from '../cases/case.constants';

const visible = `deleted_at IS NULL AND visa_stage=$1 AND
  (status='${CASE_STATUS.APPROVED}' OR (status='${CASE_STATUS.PENDING}' AND
  last_pending_confirmed_on BETWEEN $2::date - 120 AND $2::date))`;

/** 회원 사례는 회원의 현재 성별을, TXT 사례는 사례에 기록된 성별을 쓴다. */
const genderOf = (alias: string) =>
  `CASE WHEN ${alias}.source='${CASE_SOURCE.MEMBER}' THEN (SELECT u.gender FROM users u WHERE u.id=${alias}.owner_user_id) ELSE ${alias}.gender END`;

@Injectable()
export class PgStatusRepository {
  async todayApprovals(stage: number, asOfDate: string) {
    const result = await pool.query(
      `SELECT medical_work_planned, applied_on, count(*)::int approved_count
       FROM visa_cases
       WHERE deleted_at IS NULL AND visa_stage=$1
         AND status='${CASE_STATUS.APPROVED}' AND approved_on=$2::date
       GROUP BY medical_work_planned, applied_on
       ORDER BY medical_work_planned, applied_on DESC`,
      [stage, asOfDate],
    );
    return result.rows;
  }

  async groupedDays(stage: number, asOfDate: string) {
    const result = await pool.query(
      `WITH visible AS (
         SELECT c.*, ${genderOf('c')} AS eg FROM (SELECT * FROM visa_cases WHERE ${visible}) c
       )
       SELECT medical_work_planned, applied_on,
         count(*) FILTER (WHERE status='${CASE_STATUS.APPROVED}')::int approved_count,
         count(*) FILTER (WHERE status='${CASE_STATUS.PENDING}')::int pending_count,
         max(approved_on) FILTER (WHERE status='${CASE_STATUS.APPROVED}') latest_approved_on,
         count(*) FILTER (WHERE status='${CASE_STATUS.APPROVED}' AND eg='male')::int approved_male,
         count(*) FILTER (WHERE status='${CASE_STATUS.APPROVED}' AND eg='female')::int approved_female,
         count(*) FILTER (WHERE status='${CASE_STATUS.APPROVED}' AND eg IS NULL)::int approved_unknown,
         count(*) FILTER (WHERE status='${CASE_STATUS.PENDING}' AND eg='male')::int pending_male,
         count(*) FILTER (WHERE status='${CASE_STATUS.PENDING}' AND eg='female')::int pending_female,
         count(*) FILTER (WHERE status='${CASE_STATUS.PENDING}' AND eg IS NULL)::int pending_unknown
       FROM visible GROUP BY medical_work_planned, applied_on
       ORDER BY medical_work_planned, applied_on DESC`,
      [stage, asOfDate],
    );
    return result.rows;
  }

  async summaries(stage: number, asOfDate: string) {
    const result = await pool.query(
      `SELECT medical_work_planned,
         max(applied_on) FILTER (WHERE status='${CASE_STATUS.APPROVED}') latest_approved_applied_on,
         round(avg(approved_on-applied_on) FILTER (WHERE status='${CASE_STATUS.APPROVED}'),1) average_approval_days,
         count(*) FILTER (WHERE status='${CASE_STATUS.APPROVED}')::int approval_sample_count
       FROM visa_cases WHERE ${visible} GROUP BY medical_work_planned`,
      [stage, asOfDate],
    );
    return result.rows;
  }

  async cases(params: {
    stage: number;
    asOfDate: string;
    medical: boolean;
    appliedOn: string;
    afterStatus: string;
    afterId: string;
    limit: number;
  }) {
    const result = await pool.query(
      `SELECT id,status,${genderOf('visa_cases')} AS gender,applied_on,approved_on,last_pending_confirmed_on
       FROM visa_cases WHERE ${visible} AND medical_work_planned=$3 AND applied_on=$4
         AND (status,id)>($5,$6::uuid)
       ORDER BY status,id LIMIT $7`,
      [
        params.stage,
        params.asOfDate,
        params.medical,
        params.appliedOn,
        params.afterStatus,
        params.afterId,
        params.limit + 1,
      ],
    );
    return result.rows;
  }
}
