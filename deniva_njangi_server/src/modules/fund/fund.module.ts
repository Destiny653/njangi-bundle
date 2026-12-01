import { Module } from '@nestjs/common';
import { FundService } from './fund.service';
import { FundController } from './fund.controller';
import { AccountController } from './account.controller';
import { FundRepository } from './fund.repository';
import { AccountRepository } from './account.repository';
import { MemberModule } from '../member/member.module';

@Module({
  imports: [MemberModule],
  providers: [FundService, FundRepository, AccountRepository],
  controllers: [FundController, AccountController],
  exports: [FundService, FundRepository, AccountRepository],
})
export class FundModule {}
