import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CalculatorRecordController } from './calculator-record.controller';
import { CalculatorRecordRepository } from './calculator-record.repository';
import { CalculatorRecordService } from './calculator-record.service';

@Module({
  imports: [AuthModule],
  controllers: [CalculatorRecordController],
  providers: [CalculatorRecordService, CalculatorRecordRepository],
})
export class CalculatorRecordModule {}
