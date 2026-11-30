import { Module } from '@nestjs/common';
import { MemberService } from './member.service';
import { MemberController } from './member.controller';
import { MemberRepository } from './member.repository';
import { UserModule } from '../user/user.module';

@Module({
  imports: [UserModule],
  providers: [MemberService, MemberRepository],
  controllers: [MemberController],
  exports: [MemberService, MemberRepository],
})
export class MemberModule {}
