import { Body, Controller, Post, Req, Res } from '@nestjs/common';
import { API_PATHS } from '@whol/contracts';
import type { Response } from 'express';
import { AuthService, CookieRequest } from '../auth/auth.service';
import { RateLimit } from '../rate-limit';
import { FeedbackService } from './feedback.service';
import { CreateFeedbackRequestDto } from './dto/feedback-write.request.dto';

@Controller(API_PATHS.feedback.root)
export class FeedbackController {
  constructor(
    private readonly auth: AuthService,
    private readonly feedback: FeedbackService,
  ) {}

  @Post()
  @RateLimit(10, 60_000)
  async create(
    @Req() req: CookieRequest,
    @Res({ passthrough: true }) res: Response,
    @Body() body: CreateFeedbackRequestDto | unknown,
  ) {
    const user = this.auth.access(req);
    await this.auth.csrf(req);
    res.set('Cache-Control', 'private, no-store');
    return { feedback: await this.feedback.create(user.sub, body) };
  }
}
