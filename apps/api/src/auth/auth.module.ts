import { forwardRef, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { PgAuthRepository } from './auth.repository';
import { AuthService } from './auth.service';
import { KakaoClient } from './kakao.client';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [forwardRef(() => UsersModule)],
  controllers: [AuthController],
  providers: [PgAuthRepository, KakaoClient, AuthService],
  exports: [AuthService],
})
export class AuthModule {}
