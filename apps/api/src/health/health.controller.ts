import { Controller, Get } from '@nestjs/common';
import { API_PATHS } from '@whol/contracts';
import { SkipRateLimit } from '../rate-limit';

@Controller(API_PATHS.health.root)
@SkipRateLimit() // Docker 헬스체크가 컨테이너 안에서 같은 IP로 자주 호출한다.
export class HealthController {
  @Get() health() {
    return { ok: true };
  }
}
