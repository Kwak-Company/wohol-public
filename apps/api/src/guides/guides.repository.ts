import { Injectable } from '@nestjs/common';
import { pool } from '../db';
import { COMMENTS_PAGE_SIZE } from './guide.constants';

export type CommentRow = {
  id: string;
  user_id: string;
  body: string;
  nickname: string | null;
  created_at: Date;
  hidden: boolean;
  withdrawn: boolean;
};

export type AdminCommentRow = {
  id: string;
  guide_slug: string;
  body: string;
  nickname: string | null;
  created_at: Date;
  hidden: boolean;
};

@Injectable()
export class GuidesRepository {
  /** 같은 글·날짜·방문자는 한 번만 저장한다. */
  async recordView(slug: string, viewOn: string, visitorKey: Buffer): Promise<void> {
    await pool.query(
      `INSERT INTO guide_view_daily (guide_slug, view_on, visitor_key) VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING`,
      [slug, viewOn, visitorKey],
    );
  }

  async viewCounts(slugs: string[]): Promise<Map<string, number>> {
    const result = await pool.query<{ guide_slug: string; n: number }>(
      `SELECT guide_slug, count(*)::int n FROM guide_view_daily
        WHERE guide_slug = ANY($1::varchar[]) GROUP BY guide_slug`,
      [slugs],
    );
    return new Map(result.rows.map((row) => [row.guide_slug, row.n]));
  }

  /** 회원 삭제 댓글은 뺀다. 최근 댓글부터 한 페이지를 가져온다. */
  async comments(slug: string): Promise<{ rows: CommentRow[]; total: number }> {
    const [rows, total] = await Promise.all([
      pool.query<CommentRow>(
        `SELECT c.id, c.user_id, c.body, u.nickname, c.created_at,
                c.hidden_at IS NOT NULL hidden, u.deleted_at IS NOT NULL withdrawn
           FROM guide_comments c JOIN users u ON u.id = c.user_id
          WHERE c.guide_slug = $1 AND c.deleted_at IS NULL
          ORDER BY c.created_at DESC, c.id DESC LIMIT $2`,
        [slug, COMMENTS_PAGE_SIZE],
      ),
      pool.query<{ n: number }>(
        'SELECT count(*)::int n FROM guide_comments WHERE guide_slug = $1 AND deleted_at IS NULL',
        [slug],
      ),
    ]);
    return { rows: rows.rows, total: total.rows[0].n };
  }

  async author(userId: string): Promise<{ nickname: string | null } | undefined> {
    const result = await pool.query<{ nickname: string | null }>(
      'SELECT nickname FROM users WHERE id = $1 AND deleted_at IS NULL',
      [userId],
    );
    return result.rows[0];
  }

  async insertComment(slug: string, userId: string, body: string): Promise<CommentRow> {
    const result = await pool.query<CommentRow>(
      `INSERT INTO guide_comments (guide_slug, user_id, body) VALUES ($1, $2, $3)
       RETURNING id, user_id, body, created_at, false hidden, false withdrawn,
                 (SELECT nickname FROM users WHERE id = $2) nickname`,
      [slug, userId, body],
    );
    return result.rows[0];
  }

  /** 본인 댓글만 지운다. 없는 댓글과 남의 댓글을 구분해 돌려준다. */
  async softDeleteComment(
    slug: string,
    id: string,
    userId: string,
  ): Promise<'deleted' | 'forbidden' | 'missing'> {
    const found = await pool.query<{ user_id: string }>(
      'SELECT user_id FROM guide_comments WHERE id = $1 AND guide_slug = $2 AND deleted_at IS NULL',
      [id, slug],
    );
    if (!found.rows[0]) return 'missing';
    if (found.rows[0].user_id !== userId) return 'forbidden';
    await pool.query(
      'UPDATE guide_comments SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL',
      [id],
    );
    return 'deleted';
  }

  async recentComments(limit: number): Promise<AdminCommentRow[]> {
    const result = await pool.query<AdminCommentRow>(
      `SELECT c.id, c.guide_slug, c.body, u.nickname, c.created_at, c.hidden_at IS NOT NULL hidden
         FROM guide_comments c JOIN users u ON u.id = c.user_id
        WHERE c.deleted_at IS NULL
        ORDER BY c.created_at DESC, c.id DESC LIMIT $1`,
      [limit],
    );
    return result.rows;
  }

  async setHidden(id: string, adminId: string, hidden: boolean): Promise<boolean> {
    const result = await pool.query(
      hidden
        ? `UPDATE guide_comments SET hidden_at = COALESCE(hidden_at, now()),
             hidden_by = COALESCE(hidden_by, $2) WHERE id = $1 AND deleted_at IS NULL`
        : `UPDATE guide_comments SET hidden_at = NULL, hidden_by = NULL
            WHERE id = $1 AND deleted_at IS NULL AND $2::uuid IS NOT NULL`,
      [id, adminId],
    );
    return (result.rowCount ?? 0) > 0;
  }
}
