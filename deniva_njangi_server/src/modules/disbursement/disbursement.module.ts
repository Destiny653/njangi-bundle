import { Module } from '@nestjs/common';
import { DisbursementService } from './disbursement.service';
import { DisbursementController } from './disbursement.controller';
import { DisbursementRepository } from './disbursement.repository';
import { FundModule } from '../fund/fund.module';
import { MemberModule } from '../member/member.module';

@Module({
  imports: [FundModule, MemberModule],
  providers: [DisbursementService, DisbursementRepository],
  controllers: [DisbursementController],
  exports: [DisbursementService], // Export if needed
})
export class DisbursementModule {}
