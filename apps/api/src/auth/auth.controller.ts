import { Controller, Get, Post, Query, Req, Res } from '@nestjs/common';
import { API_COOKIE_PATHS, API_PATHS } from '@whol/contracts';
import { createHash, randomBytes } from 'node:crypto';
import type { Response } from 'express';
import { AppError, bad } from '../errors';
import { RateLimit } from '../rate-limit';
import { UsersService } from '../users/users.service';
import { KakaoStartQueryDto, KakaoCallbackQueryDto, CsrfResponseDto } from './dto/auth.dto';
import { AuthService, CSRF, CookieRequest, authCookie, publicOrigin } from './auth.service';

const STATE = 'wh_state',
  VERIFIER = 'wh_pkce',
  RETURN = 'wh_return';
function safeReturn(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    /[\r\n]/.test(value)
  )
    throw bad('returnTo', 'relative path required');
  return value;
}

@Controller(API_PATHS.auth.root)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}

  @Get(API_PATHS.auth.kakaoStart)
  @RateLimit(10, 60_000)
  start(@Query() query: KakaoStartQueryDto, @Res() res: Response) {
    const returnTo = safeReturn(query.returnTo || '/');
    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    const options = { ...authCookie(API_COOKIE_PATHS.kakaoFlow), maxAge: 600000 };
    res
      .cookie(STATE, state, options)
      .cookie(VERIFIER, verifier, options)
      .cookie(RETURN, returnTo, options);
    const params = new URLSearchParams({
      client_id: process.env.KAKAO_CLIENT_ID || '',
      redirect_uri: process.env.KAKAO_REDIRECT_URI || '',
      response_type: 'code',
      state,
      code_challenge_method: 'S256',
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    });
    return res.redirect(302, `https://kauth.kakao.com/oauth/authorize?${params}`);
  }

  @Get(API_PATHS.auth.kakaoCallback)
  @RateLimit(20, 60_000)
  async callback(
    @Req() req: CookieRequest,
    @Res() res: Response,
    @Query() query: KakaoCallbackQueryDto,
  ) {
    const redirect = (path: string) => res.redirect(303, `${publicOrigin()}${path}`);
    try {
      if (
        !query.code ||
        !query.state ||
        query.state !== req.cookies?.[STATE] ||
        !req.cookies?.[VERIFIER]
      ) {
        throw Error('State mismatch');
      }
      const profile = await this.auth.kakao(query.code, req.cookies[VERIFIER]);
      const id = await this.users.findOrCreateKakao(profile.subject, {
        gender: profile.gender,
        birthYear: profile.birthYear,
        birthMonth: profile.birthMonth,
        birthDay: profile.birthDay,
      });
      await this.auth.issue(id, res);
      const user = await this.users.findById(id);
      if (!user?.gender) return redirect('/welcome');
      return redirect(safeReturn(req.cookies[RETURN] || '/'));
    } catch (error) {
      const code = error instanceof AppError && error.code === 'FORBIDDEN' ? 'deleted' : 'kakao';
      return redirect(`/login?error=${code}`);
    } finally {
      for (const key of [STATE, VERIFIER, RETURN])
        res.clearCookie(key, authCookie(API_COOKIE_PATHS.kakaoFlow));
    }
  }

  @Get(API_PATHS.auth.csrf)
  @RateLimit(30, 60_000)
  async getCsrf(@Req() req: CookieRequest, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.session(req);
    const token = this.auth.csrfToken(session.sid);
    res.cookie(CSRF, token, {
      ...authCookie(API_COOKIE_PATHS.access),
      httpOnly: false,
      maxAge: 14 * 86400000,
    });
    const body: CsrfResponseDto = { token };
    res.set('Cache-Control', 'private, no-store');
    return body;
  }

  @Post(API_PATHS.auth.refresh)
  @RateLimit(20, 60_000)
  async refresh(@Req() req: CookieRequest, @Res() res: Response) {
    await this.auth.rotate(req, res);
    res.status(204).end();
  }

  @Post(API_PATHS.auth.logout)
  @RateLimit(10, 60_000)
  async logout(@Req() req: CookieRequest, @Res() res: Response) {
    await this.auth.logout(req, res);
    res.status(204).end();
  }
}
