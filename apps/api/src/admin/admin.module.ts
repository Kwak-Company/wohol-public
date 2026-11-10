import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GuidesModule } from '../guides/guides.module';
import { ImportModule } from '../imports/import.module';
import { AdminController } from './admin.controller';
import { AdminRepository } from './admin.repository';
import { AdminService } from './admin.service';

@Module({
  imports: [AuthModule, ImportModule, GuidesModule],
  controllers: [AdminController],
  providers: [AdminService, AdminRepository],
})
export class AdminModule {}
