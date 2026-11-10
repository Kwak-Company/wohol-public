import { Injectable } from '@nestjs/common';
import { pool } from '../db';

export type CalculatorRecordRow = {
  format_version: number;
  input: unknown;
  version: number;
  created_at: Date;
  updated_at: Date;
};

const COLUMNS = 'format_version, input, version, created_at, updated_at';

@Injectable()
export class CalculatorRecordRepository {
  async find(userId: string): Promise<CalculatorRecordRow | undefined> {
    const result = await pool.query<CalculatorRecordRow>(
      `SELECT ${COLUMNS} FROM second_visa_calculator_records WHERE user_id = $1`,
      [userId],
    );
    return result.rows[0];
  }

  /**
   * 기록이 없을 때만 만든다. 탈퇴한 회원에게는 만들지 않는다.
   * 회원 행을 FOR SHARE로 잠가 탈퇴 트랜잭션과 겹치면 순서대로 처리되게 한다.
   * 이미 기록이 있거나 회원이 없으면 undefined.
   */
  async insert(
    userId: string,
    formatVersion: number,
    input: unknown,
  ): Promise<CalculatorRecordRow | undefined> {
    const result = await pool.query<CalculatorRecordRow>(
      `INSERT INTO second_visa_calculator_records (user_id, format_version, input)
       SELECT u.id, $2, $3::jsonb FROM users u
        WHERE u.id = $1 AND u.deleted_at IS NULL FOR SHARE
       ON CONFLICT (user_id) DO NOTHING
       RETURNING ${COLUMNS}`,
      [userId, formatVersion, JSON.stringify(input)],
    );
    return result.rows[0];
  }

  /** 버전이 같을 때만 덮어쓰고 버전을 올린다. 맞지 않거나 기록이 없으면 undefined. */
  async update(
    userId: string,
    expectedVersion: number,
    formatVersion: number,
    input: unknown,
  ): Promise<CalculatorRecordRow | undefined> {
    const result = await pool.query<CalculatorRecordRow>(
      `UPDATE second_visa_calculator_records
          SET format_version = $3, input = $4::jsonb, version = version + 1, updated_at = now()
        WHERE user_id = $1 AND version = $2
       RETURNING ${COLUMNS}`,
      [userId, expectedVersion, formatVersion, JSON.stringify(input)],
    );
    return result.rows[0];
  }

  async delete(userId: string): Promise<void> {
    await pool.query('DELETE FROM second_visa_calculator_records WHERE user_id = $1', [userId]);
  }
}
