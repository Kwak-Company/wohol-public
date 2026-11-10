import { Injectable } from '@nestjs/common';
import { API_COOKIE_PATHS } from '@whol/contracts';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../errors';
import { PgAuthRepository } from './auth.repository';
import { KakaoClient } from './kakao.client';

export type CookieRequest = Request & { cookies: Record<string, string> };
export const authCookie = (path: string) => ({
  httpOnly: true,
  secure: true,
  sameSite: 'lax' as const,
  path,
});
export const ACCESS = 'wh_access',
  REFRESH = 'wh_refresh',
  CSRF = 'wh_csrf';
export const tokenHash = (value: string) => createHash('sha256').update(value).digest();
export function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS, authCookie(API_COOKIE_PATHS.access));
  res.clearCookie(REFRESH, authCookie(API_COOKIE_PATHS.refresh));
  res.clearCookie(CSRF, { ...authCookie(API_COOKIE_PATHS.access), httpOnly: false });
}
export const publicOrigin = () => {
  if (!process.env.PUBLIC_ORIGIN) throw Error('PUBLIC_ORIGIN required');
  return new URL(process.env.PUBLIC_ORIGIN).origin;
};
const signingSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32)
    throw Error('JWT_SECRET must be at least 32 bytes');
  return secret;
};

export function accessToken(req: CookieRequest): { sub: string; sid: string } {
  const token = req.cookies?.[ACCESS];
  if (!token) throw new AppError('UNAUTHENTICATED', 401, 'Sign in required');
  try {
    return jwt.verify(token, signingSecret(), {
      issuer: 'whol-dot-com',
      audience: 'whol-api',
      algorithms: ['HS256'],
    }) as { sub: string; sid: string };
  } catch {
    throw new AppError('UNAUTHENTICATED', 401, 'Invalid session');
  }
}

@Injectable()
export class AuthService {
  constructor(
    private readonly repository: PgAuthRepository,
    private readonly kakaoClient: KakaoClient,
  ) {}

  access(req: CookieRequest): { sub: string; sid: string } {
    return accessToken(req);
  }

  async session(req: CookieRequest) {
    try {
      return this.access(req);
    } catch {
      const token = req.cookies?.[REFRESH];
      if (!token) throw new AppError('UNAUTHENTICATED', 401, 'Sign in required');
      const found = await this.repository.currentSession(tokenHash(token));
      if (!found) throw new AppError('UNAUTHENTICATED', 401, 'Invalid session');
      return { sub: found.user_id as string, sid: found.family_id as string };
    }
  }

  csrfToken(sessionId: string): string {
    const nonce = randomBytes(32).toString('base64url');
    const signature = tokenHash(`${sessionId}.${nonce}.${signingSecret()}`).toString('base64url');
    return `${nonce}.${signature}`;
  }

  async csrf(req: CookieRequest, allowUsed = false): Promise<void> {
    const expected = req.cookies?.[CSRF],
      given = req.get('x-csrf-token');
    let requestOrigin = '';
    try {
      requestOrigin =
        req.get('origin') || (req.get('referer') ? new URL(req.get('referer')!).origin : '');
    } catch {
      /* invalid referer */
    }
    if (requestOrigin !== publicOrigin() || !expected || !given) {
      throw new AppError('FORBIDDEN', 403, 'CSRF validation failed');
    }
    const a = Buffer.from(expected),
      b = Buffer.from(given);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new AppError('FORBIDDEN', 403, 'CSRF validation failed');
    }
    let sessionId: string;
    if (allowUsed && req.cookies?.[REFRESH]) {
      const family = await this.repository.familyForToken(tokenHash(req.cookies[REFRESH]));
      if (!family) throw new AppError('FORBIDDEN', 403, 'CSRF session mismatch');
      sessionId = family;
    } else sessionId = (await this.session(req)).sid;
    const [nonce, signature] = expected.split('.');
    if (
      !nonce ||
      !signature ||
      tokenHash(`${sessionId}.${nonce}.${signingSecret()}`).toString('base64url') !== signature
    ) {
      throw new AppError('FORBIDDEN', 403, 'CSRF session mismatch');
    }
  }

  async issue(userId: string, res: Response, familyId = randomUUID()): Promise<void> {
    const refresh = randomBytes(48).toString('base64url');
    await this.repository.insertRefresh(randomUUID(), userId, familyId, tokenHash(refresh));
    this.setCookies(userId, familyId, refresh, res);
  }

  private setCookies(userId: string, familyId: string, refresh: string, res: Response): void {
    res.cookie(
      ACCESS,
      jwt.sign({ sub: userId, sid: familyId }, signingSecret(), {
        algorithm: 'HS256',
        issuer: 'whol-dot-com',
        audience: 'whol-api',
        expiresIn: '30m',
      }),
      { ...authCookie(API_COOKIE_PATHS.access), maxAge: 1800000 },
    );
    res.cookie(REFRESH, refresh, {
      ...authCookie(API_COOKIE_PATHS.refresh),
      maxAge: 14 * 86400000,
    });
  }

  async rotate(req: CookieRequest, res: Response): Promise<void> {
    await this.csrf(req, true);
    const old = req.cookies?.[REFRESH];
    if (!old) throw new AppError('UNAUTHENTICATED', 401, 'Missing refresh token');
    const next = randomBytes(48).toString('base64url');
    const rotated = await this.repository.rotate(tokenHash(old), tokenHash(next));
    if (!rotated) throw new AppError('UNAUTHENTICATED', 401, 'Refresh token reused or expired');
    this.setCookies(rotated.userId, rotated.familyId, next, res);
  }

  async logout(req: CookieRequest, res: Response): Promise<void> {
    await this.csrf(req);
    const token = req.cookies?.[REFRESH];
    if (token) await this.repository.revokeFamilyForToken(tokenHash(token));
    clearAuthCookies(res);
  }

  async revokeAllSessions(userId: string): Promise<void> {
    await this.repository.revokeAllForUser(userId);
  }

  async kakao(code: string, verifier: string) {
    return this.kakaoClient.profile(code, verifier);
  }
}
