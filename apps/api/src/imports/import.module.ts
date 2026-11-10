import { Module } from '@nestjs/common';
import { PgImportRepository } from './import.repository';
import { TxtImportService } from './import.service';

@Module({
  providers: [TxtImportService, PgImportRepository],
  exports: [TxtImportService],
})
export class ImportModule {}
