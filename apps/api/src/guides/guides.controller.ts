import { Body, Controller, Delete, Get, Param, Post, Query, Req, Res } from '@nestjs/common';
import { API_BASE_PATH, API_PATHS } from '@whol/contracts';
import { randomBytes } from 'node:crypto';
import type { Response } from 'express';
import { accessToken, AuthService, authCookie, CookieRequest } from '../auth/auth.service';
import { RateLimit } from '../rate-limit';
import { VISITOR_COOKIE, VISITOR_COOKIE_MAX_AGE_MS, VISITOR_VALUE } from './guide.constants';
import { GuidesService } from './guides.service';

function viewerId(req: CookieRequest): string | null {
  try {
    return accessToken(req).sub;
  } catch {
    return null;
  }
}

@Controller(API_PATHS.guides.root)
export class GuidesController {
  constructor(
    private readonly auth: AuthService,
    private readonly guides: GuidesService,
  ) {}

  @Get(API_PATHS.guides.views)
  @RateLimit(120, 60_000)
  async views(@Query('slugs') slugs: unknown, @Res({ passthrough: true }) res: Response) {
    res.set('Cache-Control', 'no-store');
    return this.guides.viewCounts(slugs);
  }

  /** 상세 화면이 그려진 뒤 브라우저가 보낸다. 쿠키 외 개인 식별 정보는 쓰지 않는다. */
  @Post(API_PATHS.guides.viewsBySlug)
  @RateLimit(60, 60_000)
  async recordView(@Req() req: CookieRequest, @Res() res: Response, @Param('slug') slug: string) {
    let visitor = req.cookies?.[VISITOR_COOKIE];
    if (!visitor || !VISITOR_VALUE.test(visitor)) {
      visitor = randomBytes(32).toString('base64url');
      res.cookie(VISITOR_COOKIE, visitor, {
        ...authCookie(`${API_BASE_PATH}/${API_PATHS.guides.root}`),
        maxAge: VISITOR_COOKIE_MAX_AGE_MS,
      });
    }
    await this.guides.recordView(slug, visitor, req.get('user-agent'));
    res.set('Cache-Control', 'no-store');
    res.status(204).end();
  }

  @Get(API_PATHS.guides.comments)
  @RateLimit(120, 60_000)
  async comments(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
    @Param('slug') slug: string,
  ) {
    res.set('Cache-Control', 'private, no-store');
    return this.guides.comments(slug, viewerId(req));
  }

  @Post(API_PATHS.guides.comments)
  @RateLimit(5, 60_000)
  async createComment(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
    @Param('slug') slug: string,
    @Body() body: unknown,
  ) {
    const user = this.auth.access(req);
    await this.auth.csrf(req);
    res.set('Cache-Control', 'private, no-store');
    return { comment: await this.guides.createComment(slug, user.sub, body) };
  }

  @Delete(API_PATHS.guides.commentById)
  @RateLimit(20, 60_000)
  async deleteComment(
    @Req() req: CookieRequest,
    @Res() res: Response,
    @Param('slug') slug: string,
    @Param('id') id: string,
  ) {
    const user = this.auth.access(req);
    await this.auth.csrf(req);
    await this.guides.deleteComment(slug, id, user.sub);
    res.status(204).end();
  }
}
