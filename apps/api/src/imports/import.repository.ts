import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import { pool, transaction } from '../db';
import { AppError, bad } from '../errors';
import { importDbKeys } from '../validation';
import { Candidate } from './import.validation';
import {
  SourceMessage,
  TimeCheckpoint,
  checkpointOf,
  prefixHash,
  startAfterCheckpoint,
  startAtSince,
} from './txt-source';
import { CASE_ACTOR, CASE_SOURCE } from '../cases/case.constants';
import { IMPORT_BATCH_STATUS, IMPORT_DECISION } from './import.constants';

export interface PreparedImport {
  room: string;
  sourceHash: string;
  reviewedHash: string;
  sourceLineCount: number;
  messages: string[];
  parsed: SourceMessage[];
  since?: string;
  candidates: Candidate[];
}

interface BatchRow {
  processed_message_count: number;
  canonical_prefix_sha256: string;
  checkpoint_message_at: string | null;
  checkpoint_minute_count: number | null;
  checkpoint_minute_sha256: string | null;
}

/**
 * 이번 파일에서 첫 새 메시지의 위치. 시각 체크포인트가 있으면 그것을 쓰고,
 * 체크포인트가 없는 기존 배치는 접두열이 같을 때만 이어 받거나 운영자가 준 `since`부터 받는다.
 */
function firstNewMessage(input: PreparedImport, previous: BatchRow | undefined): number {
  const { messages, parsed, since } = input;
  if (previous?.checkpoint_message_at) {
    if (since !== undefined)
      throw bad('since', 'room already has a time checkpoint; since is not allowed');
    const checkpoint: TimeCheckpoint = {
      at: previous.checkpoint_message_at,
      minuteCount: previous.checkpoint_minute_count!,
      minuteSha256: previous.checkpoint_minute_sha256!,
    };
    return startAfterCheckpoint(parsed, checkpoint);
  }
  if (since !== undefined) return startAtSince(parsed, since);
  if (!previous) return 0;
  if (
    messages.length < previous.processed_message_count ||
    prefixHash(messages, previous.processed_message_count) !== previous.canonical_prefix_sha256
  ) {
    throw new AppError(
      'CONFLICT',
      409,
      'Source prefix changed; review full difference or pass since (YYYY-MM-DD HH:mm)',
    );
  }
  return previous.processed_message_count;
}
const fingerprint = (value: string) => createHash('sha256').update(value).digest('hex');
const count = (rows: Candidate[], decision: string) =>
  rows.filter((row) => row.decision === decision).length;

@Injectable()
export class PgImportRepository {
  async preview(input: PreparedImport): Promise<Record<string, unknown>> {
    const { room, sourceHash, reviewedHash, messages, candidates } = input;
    const result = await transaction(async (client) => {
      const previousResult = await client.query(
        `SELECT * FROM txt_import_batches WHERE source_room_key=$1 AND status='${IMPORT_BATCH_STATUS.CONFIRMED}' ORDER BY confirmed_at DESC LIMIT 1 FOR UPDATE`,
        [room],
      );
      const previous = previousResult.rows[0];
      if (
        previous?.source_file_sha256 === sourceHash &&
        previous.normalized_file_sha256 === reviewedHash
      ) {
        return { batchId: previous.id, alreadyConfirmed: true };
      }
      const start = firstNewMessage(input, previous);
      const firstNewLine = input.parsed[start]?.line ?? Infinity;
      for (const row of candidates) {
        if (row.decision === IMPORT_DECISION.HOLD) continue;
        const early = row.messageRefs.find((ref) => Number(ref.slice(5)) < firstNewLine);
        if (early) throw bad('messageRefs', `${early} is before the checkpoint`);
      }
      const checkpoint = checkpointOf(input.parsed);
      const existing = await client.query(
        'SELECT id FROM txt_import_batches WHERE source_room_key=$1 AND source_file_sha256=$2 AND normalized_file_sha256=$3',
        [room, sourceHash, reviewedHash],
      );
      if (existing.rowCount) return { batchId: existing.rows[0].id, reusedPreview: true };
      await this.assertReferencesUnused(
        client,
        sourceHash,
        candidates
          .filter((row) => row.decision === IMPORT_DECISION.NEW)
          .flatMap((row) => row.messageRefs),
      );

      const counts = {
        new: count(candidates, IMPORT_DECISION.NEW),
        update: count(candidates, IMPORT_DECISION.UPDATE),
        hold: count(candidates, IMPORT_DECISION.HOLD),
      };
      const batch = await client.query(
        `INSERT INTO txt_import_batches(
          source_room_key,source_file_sha256,normalized_file_sha256,previous_batch_id,
          processed_message_count,canonical_prefix_sha256,status,new_count,update_count,hold_count,
          checkpoint_message_at,checkpoint_minute_count,checkpoint_minute_sha256,since_message_at
        ) VALUES($1,$2,$3,$4,$5,$6,'${IMPORT_BATCH_STATUS.PREVIEW}',$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
        [
          room,
          sourceHash,
          reviewedHash,
          previous?.id ?? null,
          messages.length,
          prefixHash(messages),
          counts.new,
          counts.update,
          counts.hold,
          checkpoint.at,
          checkpoint.minuteCount,
          checkpoint.minuteSha256,
          input.since ?? null,
        ],
      );
      for (let i = 0; i < candidates.length; i++) {
        const candidate = candidates[i];
        const keys = Object.keys(importDbKeys).filter((key) => key in candidate);
        const columns = keys.map((key) => importDbKeys[key]);
        const fixedColumns = [
          'batch_id',
          'row_number',
          'row_id',
          'message_refs',
          'decision',
          'target_case_id',
          'target_version',
          'reason',
          'evidence_note',
          'approval_date_basis',
        ];
        const values = [
          batch.rows[0].id,
          i + 1,
          candidate.rowId,
          candidate.messageRefs,
          candidate.decision,
          candidate.targetCaseId ?? null,
          candidate.targetVersion ?? null,
          candidate.reason ?? null,
          candidate.evidenceNote ?? null,
          candidate.approvalDateBasis ?? null,
          ...keys.map((key) => candidate[key]),
        ];
        await client.query(
          `INSERT INTO txt_import_candidates(${[...fixedColumns, ...columns].join(',')}) VALUES(${values.map((_, index) => `$${index + 1}`).join(',')})`,
          values,
        );
      }
      const omitted = await client.query(
        `SELECT count(*)::int AS n FROM visa_cases WHERE source='${CASE_SOURCE.TXT}' AND deleted_at IS NULL AND id <> ALL($1::uuid[])`,
        [
          candidates
            .filter((row) => row.decision === IMPORT_DECISION.UPDATE)
            .map((row) => row.targetCaseId),
        ],
      );
      const seen = new Set<string>(),
        duplicateSuspects: string[] = [];
      for (const row of candidates) {
        const key = `${row.visaStage}|${row.appliedOn}|${row.medicalWorkPlanned}|${row.messageRefs.join(',')}`;
        if (seen.has(key)) duplicateSuspects.push(row.rowId);
        seen.add(key);
      }
      return {
        batchId: batch.rows[0].id,
        sourceSha256: sourceHash,
        reviewedSha256: reviewedHash,
        sourceLineCount: input.sourceLineCount,
        messageCount: messages.length,
        newMessageCount: messages.length - start,
        firstNewMessageAt: input.parsed[start]?.at ?? null,
        firstNewMessageLine: input.parsed[start]?.line ?? null,
        checkpointAfterConfirm: checkpoint.at,
        candidateCount: candidates.length,
        counts,
        duplicateSuspects,
        omittedExistingTxtCaseCount: omitted.rows[0].n,
      };
    });
    return { ...result, changes: await this.previewChanges(candidates) };
  }

  /** 같은 원본에서 이미 사례로 만든 줄을 다시 신규로 넣어 중복 사례가 생기는 것을 막는다. */
  private async assertReferencesUnused(client: PoolClient, sourceHash: string, refs: string[]) {
    if (!refs.length) return;
    const found = await client.query(
      'SELECT message_ref FROM txt_visa_case_refs WHERE fingerprint = ANY($1::text[]) LIMIT 1',
      [refs.map((ref) => fingerprint(`${sourceHash}|${ref}`))],
    );
    if (found.rowCount) {
      throw new AppError(
        'CONFLICT',
        409,
        `Reference ${found.rows[0].message_ref} already imported from this source; use update or hold`,
      );
    }
  }

  async confirm(
    input: PreparedImport,
    batchId: string,
    keyId: string | null = null,
  ): Promise<Record<string, unknown>> {
    const { room, sourceHash, reviewedHash, messages, candidates } = input;
    const result = await transaction(async (client) => {
      const existing = await client.query(
        `SELECT * FROM txt_import_batches WHERE source_room_key=$1 AND source_file_sha256=$2 AND normalized_file_sha256=$3 AND status='${IMPORT_BATCH_STATUS.CONFIRMED}' FOR UPDATE`,
        [room, sourceHash, reviewedHash],
      );
      if (existing.rowCount) return { batchId: existing.rows[0].id, alreadyConfirmed: true };
      const batchResult = await client.query(
        'SELECT * FROM txt_import_batches WHERE id=$1 AND source_room_key=$2 FOR UPDATE',
        [batchId, room],
      );
      const batch = batchResult.rows[0];
      if (!batch || batch.status !== IMPORT_BATCH_STATUS.PREVIEW)
        throw new AppError('NOT_FOUND', 404, 'Preview batch missing');
      if (
        batch.source_file_sha256 !== sourceHash ||
        batch.normalized_file_sha256 !== reviewedHash ||
        batch.processed_message_count !== messages.length ||
        batch.canonical_prefix_sha256 !== prefixHash(messages)
      ) {
        throw new AppError('CONFLICT', 409, 'Files changed since preview');
      }
      const last = await client.query(
        `SELECT id FROM txt_import_batches WHERE source_room_key=$1 AND status='${IMPORT_BATCH_STATUS.CONFIRMED}' ORDER BY confirmed_at DESC LIMIT 1 FOR UPDATE`,
        [room],
      );
      if ((last.rows[0]?.id ?? null) !== batch.previous_batch_id) {
        throw new AppError('CONFLICT', 409, 'Room checkpoint advanced');
      }
      const stored = await client.query(
        'SELECT * FROM txt_import_candidates WHERE batch_id=$1 ORDER BY row_number',
        [batchId],
      );
      if (stored.rowCount !== candidates.length)
        throw new AppError('CONFLICT', 409, 'Candidate count changed');

      await this.assertReferencesUnused(
        client,
        sourceHash,
        stored.rows
          .filter((row) => row.decision === IMPORT_DECISION.NEW)
          .flatMap((row) => row.message_refs as string[]),
      );

      const targets = new Set<string>();
      for (const row of stored.rows) {
        if (row.decision !== IMPORT_DECISION.UPDATE) continue;
        if (targets.has(row.target_case_id))
          throw new AppError('CONFLICT', 409, 'Two candidates update same case');
        targets.add(row.target_case_id);
        const target = await client.query('SELECT * FROM visa_cases WHERE id=$1 FOR UPDATE', [
          row.target_case_id,
        ]);
        if (
          !target.rowCount ||
          target.rows[0].source !== CASE_SOURCE.TXT ||
          target.rows[0].deleted_at ||
          target.rows[0].version !== row.target_version
        ) {
          throw new AppError('CONFLICT', 409, 'Invalid TXT update target');
        }
      }

      for (const row of stored.rows) {
        if (row.decision === IMPORT_DECISION.HOLD) continue;
        const columns = Object.values(importDbKeys).filter((column) => column in row);
        const values = columns.map((column) => row[column]);
        let before: Record<string, unknown> | null = null;
        let after: Record<string, unknown>;
        if (row.decision === IMPORT_DECISION.NEW) {
          const inserted = await client.query(
            `INSERT INTO visa_cases(source,${columns.join(',')}) VALUES('${CASE_SOURCE.TXT}',${columns.map((_, i) => `$${i + 1}`).join(',')}) RETURNING *`,
            values,
          );
          after = inserted.rows[0];
        } else {
          const old = await client.query('SELECT * FROM visa_cases WHERE id=$1', [
            row.target_case_id,
          ]);
          before = old.rows[0];
          const updated = await client.query(
            `UPDATE visa_cases SET ${columns.map((column, i) => `${column}=$${i + 1}`).join(',')},version=version+1,updated_at=now() WHERE id=$${columns.length + 1} RETURNING *`,
            [...values, row.target_case_id],
          );
          after = updated.rows[0];
        }
        await client.query(
          `INSERT INTO visa_case_events(case_id,actor_kind,import_batch_id,before_snapshot,after_snapshot) VALUES($1,'${CASE_ACTOR.OPERATOR}',$2,$3,$4)`,
          [after.id, batchId, before, after],
        );
        for (const ref of row.message_refs) {
          await client.query(
            'INSERT INTO txt_visa_case_refs(case_id,batch_id,candidate_id,message_ref,fingerprint) VALUES($1,$2,$3,$4,$5)',
            [after.id, batchId, row.id, ref, fingerprint(`${sourceHash}|${ref}`)],
          );
        }
      }
      await client.query(
        `UPDATE txt_import_batches SET status='${IMPORT_BATCH_STATUS.CONFIRMED}',confirmed_at=now(),confirmed_by_key_id=$2,updated_at=now() WHERE id=$1`,
        [batchId, keyId],
      );
      return {
        batchId,
        confirmed: true,
        new: batch.new_count,
        updated: batch.update_count,
        held: batch.hold_count,
      };
    });
    return { ...result, changes: await this.previewChanges(candidates) };
  }

  private async previewChanges(rows: Candidate[]) {
    const changes = [];
    for (const row of rows.filter((candidate) => candidate.decision === IMPORT_DECISION.UPDATE)) {
      const result = await pool.query(
        'SELECT source,status,applied_on,approved_on,last_pending_confirmed_on,version FROM visa_cases WHERE id=$1',
        [row.targetCaseId],
      );
      const before = result.rows[0];
      changes.push({
        rowId: row.rowId,
        targetCaseId: row.targetCaseId,
        before: before
          ? {
              source: before.source,
              status: before.status,
              appliedOn: before.applied_on,
              approvedOn: before.approved_on,
              lastPendingConfirmedOn: before.last_pending_confirmed_on,
              version: before.version,
            }
          : null,
        after: {
          status: row.status,
          appliedOn: row.appliedOn,
          approvedOn: row.approvedOn ?? null,
          lastPendingConfirmedOn: row.lastPendingConfirmedOn ?? null,
        },
      });
    }
    return changes;
  }
}
