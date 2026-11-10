import { Body, Controller, Delete, Get, Param, Patch, Post, Req, Res } from '@nestjs/common';
import { API_PATHS } from '@whol/contracts';
import type { Request, Response } from 'express';
import { AuthService } from '../auth/auth.service';
import { RateLimit } from '../rate-limit';
import { CasesService } from './cases.service';
import { CreateCaseRequestDto, UpdateCaseRequestDto } from './dto/case-write.request.dto';

type CookieRequest = Request & { cookies: Record<string, string> };

@Controller(API_PATHS.cases.root)
export class CasesController {
  constructor(
    private readonly auth: AuthService,
    private readonly cases: CasesService,
  ) {}

  @Get(API_PATHS.cases.mine)
  async mine(@Req() req: CookieRequest, @Res({ passthrough: true }) res: Response) {
    const user = this.auth.access(req);
    res.set('Cache-Control', 'private, no-store');
    return { cases: await this.cases.mine(user.sub) };
  }

  @Post()
  @RateLimit(20, 60_000)
  async create(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
    @Body() body: CreateCaseRequestDto,
  ) {
    const user = this.auth.access(req);
    await this.auth.csrf(req);
    res.set('Cache-Control', 'private, no-store');
    return { case: await this.cases.create(user.sub, body) };
  }

  @Patch(API_PATHS.cases.byId)
  @RateLimit(20, 60_000)
  async patch(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body() body: UpdateCaseRequestDto,
  ) {
    const user = this.auth.access(req);
    await this.auth.csrf(req);
    res.set('Cache-Control', 'private, no-store');
    return { case: await this.cases.patch(user.sub, id, body) };
  }

  @Delete(API_PATHS.cases.byId)
  @RateLimit(20, 60_000)
  async remove(@Req() req: CookieRequest, @Res() res: Response, @Param('id') id: string) {
    const user = this.auth.access(req);
    await this.auth.csrf(req);
    await this.cases.remove(user.sub, id);
    res.status(204).end();
  }
}
