import { Controller, Get, Query, Res } from '@nestjs/common';
import { API_PATHS } from '@whol/contracts';
import type { Response } from 'express';
import { RateLimit } from '../rate-limit';
import { StatusService } from './status.service';
import { PublicCasesQueryDto } from './dto/status.request.dto';

// 공개 현황은 로그인 없이 열려 있지만 외부 접속자에게는 IP별 제한을 건다.
// 웹 서버가 홈 렌더링마다 내부망(http://api:3001)으로 부르는 호출은 IP 하나에 몰리므로 세지 않는다
// (skipInternal). 결정 근거는 docs/개발/backend/IMPLEMENTATION_NOTES.md의 "공개 현황 보호".
@Controller(API_PATHS.status.root)
export class StatusController {
  constructor(private readonly statusService: StatusService) {}

  // 브라우저는 부르지 않고 웹 서버만 부른다. 외부 호출은 스크립트뿐이라 더 좁게 건다.
  @Get()
  @RateLimit(30, 60_000, { skipInternal: true })
  async status(@Query('visaStage') stage: unknown, @Res({ passthrough: true }) res: Response) {
    res.set('Cache-Control', 'public, max-age=0, must-revalidate');
    return this.statusService.status(stage);
  }

  // 홈의 신청일 펼치기·더 보기를 브라우저가 직접 부른다. 통신사 NAT로 IP를 나눠 쓰는 경우를 고려해 넉넉히 둔다.
  @Get(API_PATHS.status.cases)
  @RateLimit(60, 60_000, { skipInternal: true })
  async cases(@Query() query: PublicCasesQueryDto, @Res({ passthrough: true }) res: Response) {
    res.set('Cache-Control', 'public, max-age=0, must-revalidate');
    return this.statusService.cases(query);
  }
}
