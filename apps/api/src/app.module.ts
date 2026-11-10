import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { CasesModule } from './cases/cases.module';
import { FeedbackModule } from './feedback/feedback.module';
import { GuidesModule } from './guides/guides.module';
import { HealthModule } from './health/health.module';
import { RateLimitGuard } from './rate-limit';
import { CalculatorRecordModule } from './second-visa-calculator/calculator-record.module';
import { PublicStatusCacheModule } from './status/status.cache';
import { StatusModule } from './status/status.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    PublicStatusCacheModule,
    HealthModule,
    AuthModule,
    UsersModule,
    CasesModule,
    StatusModule,
    FeedbackModule,
    GuidesModule,
    CalculatorRecordModule,
    AdminModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: RateLimitGuard }],
})
export class AppModule {}
