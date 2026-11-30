import {
  Module,
  MiddlewareConsumer,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './core/db/database.module';
import { UserModule } from './modules/user/user.module';
import { OrganisationModule } from './modules/organisation/organisation.module';
import { MemberModule } from './modules/member/member.module';
import { FundModule } from './modules/fund/fund.module';
import { TransactionModule } from './modules/transaction/transaction.module';
import { NotificationModule } from './modules/notification/notification.module';
import { ReportModule } from './modules/report/report.module';
import { SessionModule } from './modules/session/session.module';
import { AuthModule } from './modules/auth/auth.module';
import { DisbursementModule } from './modules/disbursement/disbursement.module';
import { LoanModule } from './modules/loan/loan.module';
import { LoggerMiddleware } from './common/middleware/logger.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    OrganisationModule,
    MemberModule,
    FundModule,
    TransactionModule,
    NotificationModule,
    ReportModule,
    UserModule,
    SessionModule,
    AuthModule,
    DisbursementModule,
    LoanModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(LoggerMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
