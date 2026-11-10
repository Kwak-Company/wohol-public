import { Body, Controller, Get, Param, Post, Req, Res } from '@nestjs/common';
import { API_PATHS } from '@whol/contracts';
import type { Response } from 'express';
import { AuthService, CookieRequest } from '../auth/auth.service';
import { AppError } from '../errors';
import { RateLimit } from '../rate-limit';
import { GuidesService } from '../guides/guides.service';
import { bearerKey } from './admin-key';
import { AdminService } from './admin.service';

@Controller(API_PATHS.admin.root)
export class AdminController {
  constructor(
    private readonly auth: AuthService,
    private readonly admin: AdminService,
    private readonly guides: GuidesService,
  ) {}

  /**
   * 관리자 확인. `Authorization: Bearer <관리자 API 키>`가 있으면 키로만 확인한다(ADR-014).
   * 키 요청은 브라우저가 자동으로 붙이지 않으므로 CSRF 검사를 하지 않는다.
   * 키로 확정한 TXT 배치에는 키 ID를 남긴다(롤백 런북용).
   * 헤더가 없으면 기존 로그인 쿠키와, 쓰기 요청에는 CSRF를 확인한다(ADR-011).
   */
  private async guard(req: CookieRequest, write: boolean): Promise<string | undefined> {
    const key = bearerKey(req.get('authorization'));
    if (key === null) throw new AppError('UNAUTHENTICATED', 401, 'Invalid API key');
    if (key !== undefined) {
      return this.admin.assertAdminKey(key);
    }
    const { sub } = this.auth.access(req);
    await this.admin.assertAdmin(sub);
    if (write) await this.auth.csrf(req, true);
    return undefined;
  }

  @Get(API_PATHS.admin.guideComments)
  @RateLimit(30, 60_000)
  async guideComments(@Req() req: CookieRequest, @Res({ passthrough: true }) res: Response) {
    const { sub } = this.auth.access(req);
    await this.admin.assertAdmin(sub);
    res.set('Cache-Control', 'private, no-store');
    return this.guides.recentComments();
  }

  @Post(API_PATHS.admin.guideCommentHidden)
  @RateLimit(30, 60_000)
  async hideGuideComment(
    @Req() req: CookieRequest,
    @Res() res: Response,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    // 숨긴 사람(hidden_by)을 회원으로 남기므로 로그인 쿠키로만 허용한다(API 키 불가).
    const { sub } = this.auth.access(req);
    await this.admin.assertAdmin(sub);
    await this.auth.csrf(req, true);
    await this.guides.setHidden(id, sub, body);
    res.status(204).end();
  }

  @Get(API_PATHS.admin.stats)
  @RateLimit(30, 60_000)
  async stats(@Req() req: CookieRequest, @Res({ passthrough: true }) res: Response) {
    await this.guard(req, false);
    res.set('Cache-Control', 'private, no-store');
    return this.admin.stats();
  }

  @Get(`${API_PATHS.admin.imports}/${API_PATHS.admin.cases}`)
  @RateLimit(20, 60_000)
  async txtCases(@Req() req: CookieRequest, @Res({ passthrough: true }) res: Response) {
    await this.guard(req, false);
    res.set('Cache-Control', 'private, no-store');
    return this.admin.txtCases();
  }

  @Post(`${API_PATHS.admin.imports}/${API_PATHS.admin.preview}`)
  @RateLimit(20, 60_000)
  async previewImport(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
    @Body() body: unknown,
  ) {
    await this.guard(req, true);
    res.set('Cache-Control', 'private, no-store');
    return this.admin.previewImport(body);
  }

  @Post(`${API_PATHS.admin.imports}/${API_PATHS.admin.confirm}`)
  @RateLimit(10, 60_000)
  async confirmImport(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
    @Body() body: unknown,
  ) {
    const keyId = await this.guard(req, true);
    res.set('Cache-Control', 'private, no-store');
    return this.admin.confirmImport(body, keyId);
  }
}
