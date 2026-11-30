import { Module, forwardRef } from '@nestjs/common';
import { SessionService } from './session.service';
import { SessionController } from './session.controller';
import { SessionRepository } from './session.repository';
import { OrganisationModule } from '../organisation/organisation.module';
import { MemberModule } from '../member/member.module';
import { TransactionModule } from '../transaction/transaction.module';
import { DisbursementModule } from '../disbursement/disbursement.module';

@Module({
  imports: [
    OrganisationModule,
    MemberModule,
    forwardRef(() => TransactionModule),
    DisbursementModule,
  ],
  providers: [SessionService, SessionRepository],
  controllers: [SessionController],
  exports: [SessionService, SessionRepository],
})
export class SessionModule {}
