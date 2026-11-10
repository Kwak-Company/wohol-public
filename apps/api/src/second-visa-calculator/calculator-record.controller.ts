import { Body, Controller, Delete, Get, Put, Req, Res } from '@nestjs/common';
import { API_PATHS, type CalculatorRecordResponse } from '@whol/contracts';
import type { Response } from 'express';
import { AuthService, CookieRequest } from '../auth/auth.service';
import { RateLimit } from '../rate-limit';
import { CalculatorRecordService } from './calculator-record.service';

/** 세컨 비자 근무일 계산기 회원 기록. 로그인 회원 본인 기록만 다룬다(PRD-second-visa-calculator F5). */
@Controller(API_PATHS.secondVisaCalculator.root)
export class CalculatorRecordController {
  constructor(
    private readonly auth: AuthService,
    private readonly records: CalculatorRecordService,
  ) {}

  @Get(API_PATHS.secondVisaCalculator.record)
  @RateLimit(60, 60_000)
  async mine(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CalculatorRecordResponse> {
    const user = this.auth.access(req);
    res.set('Cache-Control', 'private, no-store');
    return { record: await this.records.mine(user.sub) };
  }

  @Put(API_PATHS.secondVisaCalculator.record)
  @RateLimit(60, 60_000)
  async save(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
    @Body() body: unknown,
  ): Promise<CalculatorRecordResponse> {
    const user = this.auth.access(req);
    await this.auth.csrf(req);
    res.set('Cache-Control', 'private, no-store');
    return { record: await this.records.save(user.sub, body) };
  }

  @Delete(API_PATHS.secondVisaCalculator.record)
  @RateLimit(20, 60_000)
  async remove(@Req() req: CookieRequest, @Res() res: Response) {
    const user = this.auth.access(req);
    await this.auth.csrf(req);
    await this.records.remove(user.sub);
    res.set('Cache-Control', 'private, no-store');
    res.status(204).end();
  }
}
