import { Injectable } from '@nestjs/common';
import type {
  AdminGuideComment,
  GuideComment,
  GuideComments,
  GuideViewCounts,
} from '@whol/contracts';
import { createHash } from 'node:crypto';
import { AppError, bad } from '../errors';
import { exactObject, koreanToday } from '../validation';
import {
  BOT_USER_AGENT,
  GUIDE_COMMENT_MAX_LENGTH,
  guideSlug,
  VIEW_SLUGS_MAX,
} from './guide.constants';
import { CommentRow, GuidesRepository } from './guides.repository';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ADMIN_RECENT_LIMIT = 50;

export function isBot(userAgent: string | undefined): boolean {
  return !userAgent || BOT_USER_AGENT.test(userAgent);
}

function commentId(value: unknown): string {
  if (typeof value !== 'string' || !UUID.test(value)) throw bad('id', 'invalid id');
  return value;
}

function toComment(row: CommentRow, viewerId: string | null): GuideComment {
  const state = row.withdrawn ? 'withdrawn' : row.hidden ? 'hidden' : 'visible';
  return {
    id: row.id,
    body: state === 'visible' ? row.body : null,
    nickname: state === 'withdrawn' ? null : row.nickname,
    state,
    mine: viewerId !== null && viewerId === row.user_id && !row.withdrawn,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

@Injectable()
export class GuidesService {
  constructor(private readonly repository: GuidesRepository) {}

  /** 로봇은 저장하지 않는다. 같은 한국 날짜의 중복은 DB가 무시한다. */
  async recordView(slugValue: unknown, visitorValue: string, userAgent?: string): Promise<void> {
    const slug = guideSlug(slugValue);
    if (isBot(userAgent)) return;
    const key = createHash('sha256').update(visitorValue).digest();
    await this.repository.recordView(slug, koreanToday(), key);
  }

  async viewCounts(slugsValue: unknown): Promise<GuideViewCounts> {
    if (typeof slugsValue !== 'string' || !slugsValue) throw bad('slugs', 'required');
    const slugs = [...new Set(slugsValue.split(','))];
    if (slugs.length > VIEW_SLUGS_MAX) throw bad('slugs', `max ${VIEW_SLUGS_MAX}`);
    slugs.forEach((slug) => guideSlug(slug, 'slugs'));
    const counts = await this.repository.viewCounts(slugs);
    return { counts: Object.fromEntries(slugs.map((slug) => [slug, counts.get(slug) ?? 0])) };
  }

  async comments(slugValue: unknown, viewerId: string | null): Promise<GuideComments> {
    const { rows, total } = await this.repository.comments(guideSlug(slugValue));
    // 최근 한 페이지를 가져와 오래된 순서로 보여준다.
    return { comments: rows.reverse().map((row) => toComment(row, viewerId)), total };
  }

  async createComment(slugValue: unknown, userId: string, input: unknown): Promise<GuideComment> {
    const slug = guideSlug(slugValue);
    const value = exactObject(input, ['body']);
    if (typeof value.body !== 'string' || !value.body.trim()) throw bad('body', 'required');
    const body = value.body.replace(/\r\n?/g, '\n').trim();
    if (body.length > GUIDE_COMMENT_MAX_LENGTH) {
      throw bad('body', `max ${GUIDE_COMMENT_MAX_LENGTH} characters`);
    }
    const author = await this.repository.author(userId);
    if (!author) throw new AppError('UNAUTHENTICATED', 401, 'User not found');
    if (!author.nickname) throw new AppError('NICKNAME_REQUIRED', 409, 'Set a nickname first');
    return toComment(await this.repository.insertComment(slug, userId, body), userId);
  }

  async deleteComment(slugValue: unknown, idValue: unknown, userId: string): Promise<void> {
    const result = await this.repository.softDeleteComment(
      guideSlug(slugValue),
      commentId(idValue),
      userId,
    );
    if (result === 'missing') throw new AppError('NOT_FOUND', 404, 'Comment not found');
    if (result === 'forbidden') throw new AppError('FORBIDDEN', 403, 'Not your comment');
  }

  async recentComments(): Promise<{ comments: AdminGuideComment[] }> {
    const rows = await this.repository.recentComments(ADMIN_RECENT_LIMIT);
    return {
      comments: rows.map((row) => ({
        id: row.id,
        guideSlug: row.guide_slug,
        body: row.body,
        nickname: row.nickname,
        hidden: row.hidden,
        createdAt: new Date(row.created_at).toISOString(),
      })),
    };
  }

  async setHidden(idValue: unknown, adminId: string, input: unknown): Promise<void> {
    const id = commentId(idValue);
    const value = exactObject(input, ['hidden']);
    if (typeof value.hidden !== 'boolean') throw bad('hidden', 'boolean required');
    if (!(await this.repository.setHidden(id, adminId, value.hidden))) {
      throw new AppError('NOT_FOUND', 404, 'Comment not found');
    }
  }
}
