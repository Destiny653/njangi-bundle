import { Module } from '@nestjs/common';
import { ApprovalService } from './approval.service';
import { ApprovalController } from './approval.controller';
import { SavingsModule } from '../savings/savings.module';
import { LoanModule } from '../loan/loan.module';

@Module({
  imports: [SavingsModule, LoanModule],
  providers: [ApprovalService],
  controllers: [ApprovalController],
  exports: [ApprovalService],
})
export class ApprovalModule {}
