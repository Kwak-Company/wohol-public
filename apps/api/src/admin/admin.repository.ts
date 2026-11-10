import { Injectable } from '@nestjs/common';
import { pool } from '../db';
import { CASE_SOURCE } from '../cases/case.constants';

const seoulDay = (column: string) => `to_char(${column} AT TIME ZONE 'Asia/Seoul','YYYY-MM-DD')`;

@Injectable()
export class AdminRepository {
  async isAdmin(userId: string): Promise<boolean> {
    const result = await pool.query(
      'SELECT is_admin FROM users WHERE id=$1 AND deleted_at IS NULL',
      [userId],
    );
    return result.rows[0]?.is_admin === true;
  }

  /** 유효한 관리자 API 키의 주인을 찾고 마지막 사용 시각을 남긴다. 폐기됐거나 탈퇴한 주인의 키는 찾지 않는다. */
  async apiKeyOwner(
    hash: Buffer,
  ): Promise<{ keyId: string; userId: string; isAdmin: boolean } | undefined> {
    const result = await pool.query(
      `UPDATE admin_api_keys k SET last_used_at=now()
         FROM users u
        WHERE k.key_hash=$1 AND k.revoked_at IS NULL AND u.id=k.user_id AND u.deleted_at IS NULL
        RETURNING k.id, k.user_id, u.is_admin`,
      [hash],
    );
    const row = result.rows[0];
    return row
      ? { keyId: row.id as string, userId: row.user_id as string, isAdmin: row.is_admin === true }
      : undefined;
  }

  /** 주입 검수용: 활성 TXT 사례의 갱신 대상 키와 비교 값. 닉네임·원문은 저장돼 있지 않다. */
  async txtCases() {
    const result = await pool.query(
      `SELECT id, version, visa_stage, medical_work_planned, status, gender,
              applied_on, approved_on, last_pending_confirmed_on
         FROM visa_cases WHERE source='${CASE_SOURCE.TXT}' AND deleted_at IS NULL
         ORDER BY applied_on, id`,
    );
    return result.rows.map((row) => ({
      id: row.id as string,
      version: row.version as number,
      visaStage: row.visa_stage as number,
      medicalWorkPlanned: row.medical_work_planned as boolean,
      status: row.status as string,
      gender: row.gender as string | null,
      appliedOn: row.applied_on as string,
      approvedOn: row.approved_on as string | null,
      lastPendingConfirmedOn: row.last_pending_confirmed_on as string | null,
    }));
  }

  async stats(today: string, days: number) {
    const [
      users,
      usersByDay,
      cases,
      casesByDay,
      feedback,
      recentUsers,
      recentCases,
      recentFeedback,
    ] = await Promise.all([
      pool.query(
        `SELECT count(*) FILTER (WHERE deleted_at IS NULL)::int total,
             count(*) FILTER (WHERE deleted_at IS NOT NULL)::int deleted,
             count(*) FILTER (WHERE deleted_at IS NULL AND ${seoulDay('created_at')}=$1)::int today,
             count(*) FILTER (WHERE deleted_at IS NULL AND created_at >= now() - interval '7 days')::int last7d,
             count(*) FILTER (WHERE deleted_at IS NULL AND gender IS NOT NULL)::int with_gender,
             count(*) FILTER (WHERE deleted_at IS NULL AND nickname IS NOT NULL)::int with_nickname
           FROM users`,
        [today],
      ),
      pool.query(
        `SELECT ${seoulDay('created_at')} d, count(*)::int n FROM users
           WHERE deleted_at IS NULL AND created_at >= now() - ($1::int || ' days')::interval
           GROUP BY 1 ORDER BY 1`,
        [days],
      ),
      pool.query(
        `SELECT source, status, count(*)::int n,
             count(*) FILTER (WHERE ${seoulDay('created_at')}=$1)::int today,
             count(*) FILTER (WHERE created_at >= now() - interval '7 days')::int last7d
           FROM visa_cases WHERE deleted_at IS NULL GROUP BY source, status`,
        [today],
      ),
      pool.query(
        `SELECT ${seoulDay('created_at')} d, count(*)::int n FROM visa_cases
           WHERE deleted_at IS NULL AND source='${CASE_SOURCE.MEMBER}'
             AND created_at >= now() - ($1::int || ' days')::interval
           GROUP BY 1 ORDER BY 1`,
        [days],
      ),
      pool.query(
        `SELECT count(*)::int total,
             count(*) FILTER (WHERE created_at >= now() - interval '7 days')::int last7d
           FROM user_feedback`,
      ),
      pool.query(
        `SELECT nickname, gender, created_at FROM users
           WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 8`,
      ),
      pool.query(
        `SELECT c.visa_stage, c.status, c.applied_on::text applied_on, c.created_at, u.nickname
           FROM visa_cases c LEFT JOIN users u ON u.id=c.owner_user_id
           WHERE c.deleted_at IS NULL AND c.source='${CASE_SOURCE.MEMBER}'
           ORDER BY c.created_at DESC LIMIT 8`,
      ),
      pool.query(
        `SELECT f.message, f.created_at, u.nickname
           FROM user_feedback f LEFT JOIN users u ON u.id=f.user_id
           ORDER BY f.created_at DESC LIMIT 8`,
      ),
    ]);
    return {
      users: users.rows[0],
      usersByDay: usersByDay.rows,
      cases: cases.rows,
      casesByDay: casesByDay.rows,
      feedback: feedback.rows[0],
      recentUsers: recentUsers.rows,
      recentCases: recentCases.rows,
      recentFeedback: recentFeedback.rows,
    };
  }
}
