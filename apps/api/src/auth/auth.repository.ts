import { Injectable } from '@nestjs/common';
import { pool, transaction } from '../db';

@Injectable()
export class PgAuthRepository {
  async currentSession(tokenHash: Buffer) {
    const result = await pool.query(
      'SELECT user_id,family_id FROM auth_refresh_tokens WHERE token_hash=$1 AND used_at IS NULL AND revoked_at IS NULL AND expires_at>now()',
      [tokenHash],
    );
    return result.rows[0] ?? null;
  }

  async familyForToken(tokenHash: Buffer): Promise<string | null> {
    const result = await pool.query(
      'SELECT family_id FROM auth_refresh_tokens WHERE token_hash=$1',
      [tokenHash],
    );
    return result.rows[0]?.family_id ?? null;
  }

  async insertRefresh(
    id: string,
    userId: string,
    familyId: string,
    tokenHash: Buffer,
  ): Promise<void> {
    await pool.query(
      "INSERT INTO auth_refresh_tokens(id,user_id,family_id,token_hash,expires_at) VALUES($1,$2,$3,$4,now()+interval '14 days')",
      [id, userId, familyId, tokenHash],
    );
  }

  async rotate(
    tokenHash: Buffer,
    nextHash: Buffer,
  ): Promise<{ userId: string; familyId: string } | null> {
    return transaction(async (client) => {
      const result = await client.query(
        'SELECT * FROM auth_refresh_tokens WHERE token_hash=$1 FOR UPDATE',
        [tokenHash],
      );
      if (!result.rowCount) return null;
      const previous = result.rows[0];
      if (previous.used_at || previous.revoked_at || new Date(previous.expires_at) < new Date()) {
        await client.query(
          'UPDATE auth_refresh_tokens SET revoked_at=now() WHERE family_id=$1 AND revoked_at IS NULL',
          [previous.family_id],
        );
        return null;
      }
      await client.query('UPDATE auth_refresh_tokens SET used_at=now() WHERE id=$1', [previous.id]);
      await client.query(
        'INSERT INTO auth_refresh_tokens(user_id,family_id,token_hash,expires_at) VALUES($1,$2,$3,$4)',
        [previous.user_id, previous.family_id, nextHash, previous.expires_at],
      );
      return { userId: previous.user_id, familyId: previous.family_id };
    });
  }

  async revokeFamilyForToken(tokenHash: Buffer): Promise<void> {
    const familyId = await this.familyForToken(tokenHash);
    if (familyId)
      await pool.query(
        'UPDATE auth_refresh_tokens SET revoked_at=now() WHERE family_id=$1 AND revoked_at IS NULL',
        [familyId],
      );
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await pool.query(
      'UPDATE auth_refresh_tokens SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL',
      [userId],
    );
  }
}
