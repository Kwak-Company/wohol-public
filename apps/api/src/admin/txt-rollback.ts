import type { PoolClient } from 'pg';
import { transaction } from '../db';

/**
 * 특정 시각 이후의 TXT 주입을 통째로 되돌린다(docs/개발/operations/ADMIN_KEY_RUNBOOK.md).
 * 관리자 키가 새거나 잘못된 데이터가 들어왔을 때 "그 시각 이전 상태"로 돌리는 용도다.
 *
 * 대상: since 이후 확정된 TXT 배치 + since 이후 만든 미확정(preview) 배치.
 * 회원이 직접 쓴 사례는 키로 바꿀 수 없으므로 대상이 아니다.
 * - 대상 배치가 새로 만든 사례는 지운다.
 * - 대상 배치가 갱신한 사례는 첫 갱신 직전 스냅숏으로 되돌린다.
 * - 배치·후보·이벤트·메시지 참조를 지워 방별 체크포인트가 since 이전 배치로 돌아간다.
 */
export type RollbackPlan = {
  since: string;
  batches: {
    id: string;
    room: string;
    status: string;
    createdAt: string;
    confirmedAt: string | null;
    keyId: string | null;
  }[];
  deleteCases: string[];
  restoreCases: string[];
};

/** `YYYY-MM-DD`는 한국 시간 자정, 그 외에는 시간대가 붙은 ISO 시각만 받는다. */
export function parseSince(value: string | undefined): Date {
  if (!value) throw Error('--since 필요 (예: 2026-12-04 또는 2026-12-04T09:00:00+09:00)');
  const text = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00+09:00` : value;
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(text))
    throw Error('--since 시각에는 시간대(Z 또는 +09:00)가 필요');
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) throw Error('--since 형식이 올바르지 않습니다');
  return date;
}

async function plan(client: PoolClient, since: Date): Promise<RollbackPlan> {
  const batches = await client.query(
    `SELECT id, source_room_key, status, created_at, confirmed_at, confirmed_by_key_id
       FROM txt_import_batches
      WHERE confirmed_at >= $1 OR (status = 'preview' AND created_at >= $1)
      ORDER BY created_at
      FOR UPDATE`,
    [since],
  );
  const ids = batches.rows.map((row) => row.id as string);
  // 사례마다 대상 배치의 가장 이른 이벤트를 본다. before가 없으면 그 배치가 만든 사례다.
  const firsts = await client.query(
    `SELECT DISTINCT ON (case_id) case_id, before_snapshot IS NULL AS created
       FROM visa_case_events
      WHERE import_batch_id = ANY($1::uuid[])
      ORDER BY case_id, created_at, id`,
    [ids],
  );
  return {
    since: since.toISOString(),
    batches: batches.rows.map((row) => ({
      id: row.id,
      room: row.source_room_key,
      status: row.status,
      createdAt: new Date(row.created_at).toISOString(),
      confirmedAt: row.confirmed_at ? new Date(row.confirmed_at).toISOString() : null,
      keyId: row.confirmed_by_key_id,
    })),
    deleteCases: firsts.rows.filter((row) => row.created).map((row) => row.case_id),
    restoreCases: firsts.rows.filter((row) => !row.created).map((row) => row.case_id),
  };
}

/** apply=false면 바꾸지 않고 계획만 돌려준다. 전체가 한 트랜잭션이라 중간 실패 시 아무것도 바뀌지 않는다. */
export function rollbackTxtSince(since: Date, apply: boolean): Promise<RollbackPlan> {
  return transaction(async (client) => {
    const result = await plan(client, since);
    if (!apply || !result.batches.length) return result;
    const ids = result.batches.map((batch) => batch.id);
    // 대상 배치가 아닌 이벤트가 대상 사례에 남아 있으면 범위 계산이 틀린 것이므로 멈춘다.
    const foreign = await client.query(
      `SELECT count(*)::int AS n FROM visa_case_events
        WHERE case_id = ANY($1::uuid[])
          AND (import_batch_id IS NULL OR NOT import_batch_id = ANY($2::uuid[]))
          AND created_at >= (SELECT min(created_at) FROM visa_case_events
                              WHERE case_id = ANY($1::uuid[]) AND import_batch_id = ANY($2::uuid[]))`,
      [[...result.deleteCases, ...result.restoreCases], ids],
    );
    if (foreign.rows[0].n > 0) throw Error('대상 사례에 다른 경로의 이후 변경이 있어 중단했습니다');
    await client.query(
      `UPDATE visa_cases v
          SET (source, owner_user_id, visa_stage, applied_on, medical_work_planned, status,
               approved_on, last_pending_confirmed_on, job_confirmed, job_start_on, urgent_request,
               health_exam_done, additional_documents, gender, version, deleted_at, created_at,
               updated_at)
            = (r.source, r.owner_user_id, r.visa_stage, r.applied_on, r.medical_work_planned,
               r.status, r.approved_on, r.last_pending_confirmed_on, r.job_confirmed,
               r.job_start_on, r.urgent_request, r.health_exam_done, r.additional_documents,
               r.gender, r.version, r.deleted_at, r.created_at, r.updated_at)
         FROM (SELECT DISTINCT ON (case_id) case_id, before_snapshot
                 FROM visa_case_events
                WHERE import_batch_id = ANY($1::uuid[])
                ORDER BY case_id, created_at, id) e,
              LATERAL jsonb_populate_record(NULL::visa_cases, e.before_snapshot) r
        WHERE v.id = e.case_id AND e.before_snapshot IS NOT NULL`,
      [ids],
    );
    await client.query('DELETE FROM txt_visa_case_refs WHERE batch_id = ANY($1::uuid[])', [ids]);
    await client.query('DELETE FROM visa_case_events WHERE import_batch_id = ANY($1::uuid[])', [
      ids,
    ]);
    await client.query('DELETE FROM txt_import_candidates WHERE batch_id = ANY($1::uuid[])', [ids]);
    await client.query('DELETE FROM visa_cases WHERE id = ANY($1::uuid[])', [result.deleteCases]);
    await client.query('DELETE FROM txt_import_batches WHERE id = ANY($1::uuid[])', [ids]);
    return result;
  });
}
