import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { pool, transaction } from '../db';
import { dbKeys } from '../validation';
import { VisaCaseEntity } from './entities/visa-case.entity';
import { CASE_ACTOR, CASE_SOURCE } from './case.constants';

const activeSql = `source='${CASE_SOURCE.MEMBER}' AND owner_user_id=$1 AND deleted_at IS NULL`;

function fieldsOf(values: Record<string, unknown>) {
  return Object.entries(dbKeys)
    .filter(([key]) => key in values)
    .map(([key, column]) => ({ column, value: values[key] }));
}

export class PgMemberCaseTransaction {
  constructor(
    private readonly client: PoolClient,
    private readonly userId: string,
  ) {}

  async active(): Promise<VisaCaseEntity[]> {
    const result = await this.client.query(
      `SELECT * FROM visa_cases WHERE ${activeSql} ORDER BY visa_stage FOR UPDATE`,
      [this.userId],
    );
    return result.rows;
  }

  async ownerGender(): Promise<string | null> {
    const result = await this.client.query('SELECT gender FROM users WHERE id=$1', [this.userId]);
    return result.rows[0]?.gender ?? null;
  }

  async findAny(id: string): Promise<VisaCaseEntity | null> {
    const result = await this.client.query(
      `SELECT * FROM visa_cases WHERE id=$1 AND source='${CASE_SOURCE.MEMBER}' AND owner_user_id=$2 FOR UPDATE`,
      [id, this.userId],
    );
    return result.rows[0] ?? null;
  }

  async insert(values: Record<string, unknown>): Promise<VisaCaseEntity> {
    const fields = fieldsOf(values);
    const columns = fields.map((field) => field.column);
    const params = fields.map((field) => field.value);
    const result = await this.client.query(
      `INSERT INTO visa_cases(source,owner_user_id,gender,${columns.join(',')}) VALUES('${CASE_SOURCE.MEMBER}',$1,(SELECT gender FROM users WHERE id=$1),${columns.map((_, i) => `$${i + 2}`).join(',')}) RETURNING *`,
      [this.userId, ...params],
    );
    return result.rows[0];
  }

  async update(id: string, values: Record<string, unknown>): Promise<VisaCaseEntity> {
    const fields = fieldsOf(values);
    const assignments = fields.map((field, i) => `${field.column}=$${i + 1}`);
    assignments.push('gender=(SELECT gender FROM users WHERE id=owner_user_id)');
    const result = await this.client.query(
      `UPDATE visa_cases SET ${assignments.join(',')},version=version+1,updated_at=now() WHERE id=$${fields.length + 1} RETURNING *`,
      [...fields.map((field) => field.value), id],
    );
    return result.rows[0];
  }

  async withdraw(id: string): Promise<VisaCaseEntity> {
    const result = await this.client.query(
      'UPDATE visa_cases SET deleted_at=now(),version=version+1,updated_at=now() WHERE id=$1 RETURNING *',
      [id],
    );
    return result.rows[0];
  }

  async recordEvent(
    caseId: string,
    before: VisaCaseEntity | null,
    after: VisaCaseEntity,
  ): Promise<void> {
    await this.client.query(
      `INSERT INTO visa_case_events(case_id,actor_kind,before_snapshot,after_snapshot) VALUES($1,'${CASE_ACTOR.MEMBER}',$2,$3)`,
      [caseId, before, after],
    );
  }
}

@Injectable()
export class PgCasesRepository {
  async mine(userId: string): Promise<VisaCaseEntity[]> {
    const result = await pool.query(
      `SELECT * FROM visa_cases WHERE source='${CASE_SOURCE.MEMBER}' AND owner_user_id=$1 ORDER BY created_at DESC`,
      [userId],
    );
    return result.rows;
  }

  async forOwner<T>(
    userId: string,
    operation: (tx: PgMemberCaseTransaction) => Promise<T>,
  ): Promise<T> {
    return transaction(async (client) => {
      await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [userId]);
      return operation(new PgMemberCaseTransaction(client, userId));
    });
  }
}
