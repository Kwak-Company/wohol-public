import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { json, type NextFunction, type Request, type Response } from 'express';
import { API_BASE_PATH, API_PATHS, API_PREFIX } from '@whol/contracts';
import { AppModule } from './app.module';
import { ErrorFilter } from './errors';
import { SuccessEnvelopeInterceptor } from './response.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Caddy가 유일한 리버스 프록시 홉이므로 1홉만 신뢰해 req.ip가 실제 접속자 주소가 되게 한다.
  // (rate limit이 이 값으로 접속자를 구분한다.)
  app.set('trust proxy', 1);
  app.setGlobalPrefix(API_PREFIX);
  // 원본 TXT(수백 KB)를 받는 관리자 주입 경로만 본문 한도를 늘린다. 다른 경로는 기본 한도를 유지한다.
  // 주의: Nest는 이름이 `jsonParser`인 미들웨어가 이미 있으면 전역 JSON 파서를 등록하지 않는다.
  // express.json()을 그대로 넘기면 다른 모든 경로의 JSON 본문이 비게 되므로 이름이 다른 함수로 감싼다.
  const adminImportJson = json({ limit: '4mb' });
  app.use(
    `${API_BASE_PATH}/${API_PATHS.admin.root}/${API_PATHS.admin.imports}`,
    function adminImportBody(req: Request, res: Response, next: NextFunction) {
      adminImportJson(req, res, next);
    },
  );
  app.use(cookieParser());
  app.useGlobalFilters(new ErrorFilter());
  app.useGlobalInterceptors(new SuccessEnvelopeInterceptor());
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT || 3001), '0.0.0.0');
}

bootstrap().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
