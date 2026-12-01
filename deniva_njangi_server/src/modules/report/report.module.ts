import { Module } from '@nestjs/common';
import { ReportService } from './report.service';
import { ReportController } from './report.controller';
import { LoanModule } from '../loan/loan.module';
import { NjangiModule } from '../njangi/njangi.module';

@Module({
  imports: [LoanModule, NjangiModule],
  providers: [ReportService],
  controllers: [ReportController],
  exports: [ReportService],
})
export class ReportModule {}
