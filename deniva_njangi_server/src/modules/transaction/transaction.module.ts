import { Module, forwardRef } from '@nestjs/common';
import { TransactionService } from './transaction.service';
import { TransactionController } from './transaction.controller';
import { TransactionRepository } from './transaction.repository';
import { FundModule } from '../fund/fund.module';
import { SessionModule } from '../session/session.module';

import { MemberModule } from '../member/member.module';

@Module({
  imports: [FundModule, MemberModule, forwardRef(() => SessionModule)],
  providers: [TransactionService, TransactionRepository],
  controllers: [TransactionController],
  exports: [TransactionRepository],
})
export class TransactionModule {}
