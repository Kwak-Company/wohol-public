import { Module } from '@nestjs/common';
import { StatusController } from './status.controller';
import { PgStatusRepository } from './status.repository';
import { StatusService } from './status.service';

@Module({
  controllers: [StatusController],
  providers: [StatusService, PgStatusRepository],
})
export class StatusModule {}
