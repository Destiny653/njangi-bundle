import { Module } from '@nestjs/common';
import { OrganisationService } from './organisation.service';
import { OrganisationController } from './organisation.controller';
import { OrganisationRepository } from './organisation.repository';
import { UserModule } from '../user/user.module';
import { MemberModule } from '../member/member.module';

@Module({
  imports: [UserModule, MemberModule],
  providers: [OrganisationService, OrganisationRepository],
  controllers: [OrganisationController],
  exports: [OrganisationService, OrganisationRepository],
})
export class OrganisationModule {}
