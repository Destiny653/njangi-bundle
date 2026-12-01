import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  HttpException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { SessionRepository } from './session.repository';
import { OrganisationRepository } from '../organisation/organisation.repository';
import { MemberRepository } from '../member/member.repository';
import { TransactionRepository } from '../transaction/transaction.repository';
import { addWeeks, addMonths, parseISO } from 'date-fns';
import { AssignBeneficiaryDto } from './dto/assign-beneficiary.dto';
import { DisbursementService } from '../disbursement/disbursement.service';
import * as schema from '../../core/db/schemas';

@Injectable()
export class SessionService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly organisationRepository: OrganisationRepository,
    private readonly memberRepository: MemberRepository,
    private readonly transactionRepository: TransactionRepository,
    private readonly disbursementService: DisbursementService,
  ) {}

  private async ensureTenantSession(id: string, orgId?: string) {
    const session = await this.sessionRepository.findById(id);
    if (!session) throw new NotFoundException('Session not found');
    if (orgId && session.organisationId !== orgId) {
      throw new ForbiddenException('Session does not belong to this organisation');
    }
    return session;
  }

  async generateCycle(organisationId: string, startDate: string) {
    try {
      const organisation =
        await this.organisationRepository.findById(organisationId);
      if (!organisation) {
        throw new NotFoundException('Organisation not found');
      }

      const members =
        await this.memberRepository.findByOrganisation(organisationId);
      if (members.length === 0) {
        throw new BadRequestException(
          'Cannot generate a cycle with no members',
        );
      }

      const frequency = organisation.meetingFrequency || 'weekly';
      let currentDate = parseISO(startDate);
      const sessions: (typeof schema.sessions.$inferInsert)[] = [];

      for (let i = 0; i < members.length; i++) {
        sessions.push({
          organisationId,
          sessionNumber: i + 1,
          title: `Session ${i + 1}`,
          date: new Date(currentDate),
          status: 'scheduled',
          code: '',
        });

        if (frequency === 'weekly') {
          currentDate = addWeeks(currentDate, 1);
        } else if (frequency === 'monthly') {
          currentDate = addMonths(currentDate, 1);
        } else {
          currentDate = addWeeks(currentDate, 1);
        }
      }

      return await this.sessionRepository.createMany(sessions);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async findAll(organisationId: string, duration?: string) {
    try {
      return await this.sessionRepository.findByOrganisation(
        organisationId,
        duration,
      );
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async findOne(id: string, orgId?: string) {
    try {
      const session = await this.ensureTenantSession(id, orgId);
      const contributions = await this.transactionRepository.findBySession(id);

      return {
        ...session,
        contributions,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async update(id: string, data: any, orgId?: string) {
    try {
      await this.ensureTenantSession(id, orgId);
      const { organisationId: _ignored, id: _ignoredId, ...safeData } = data;
      return await this.sessionRepository.update(id, {
        ...safeData,
        updatedAt: new Date(),
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(error.message);
    }
  }

  async remove(id: string, orgId?: string) {
    try {
      await this.ensureTenantSession(id, orgId);
      return await this.sessionRepository.remove(id);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(error.message);
    }
  }

  async assignBeneficiary(
    sessionId: string,
    data: AssignBeneficiaryDto,
    orgId?: string,
  ) {
    try {
      const session = await this.ensureTenantSession(sessionId, orgId);
      const member = await this.memberRepository.findById(data.beneficiaryId);
      if (!member || member.organisationId !== session.organisationId) {
        throw new NotFoundException('Member not found in organisation');
      }

      await this.sessionRepository.update(sessionId, {
        beneficiaryId: data.beneficiaryId,
        updatedAt: new Date(),
      });

      let estimatedPayout = 0;
      if (data.ruleId) {
        estimatedPayout = await this.disbursementService.calculate(
          data.ruleId,
          data.beneficiaryId,
          session.organisationId,
        );
      }

      const updatedSession = await this.sessionRepository.findById(sessionId);
      return {
        ...updatedSession,
        estimatedPayout,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async startSession(id: string, orgId?: string) {
    const session = await this.ensureTenantSession(id, orgId);
    if (session.status !== 'scheduled') {
      throw new BadRequestException('Only scheduled sessions can be started');
    }
    return await this.sessionRepository.update(id, {
      status: 'ongoing',
      updatedAt: new Date(),
    });
  }

  async completeSession(id: string, orgId?: string) {
    const session = await this.ensureTenantSession(id, orgId);
    if (session.status !== 'ongoing') {
      throw new BadRequestException('Only ongoing sessions can be completed');
    }
    return await this.sessionRepository.update(id, {
      status: 'completed',
      updatedAt: new Date(),
    });
  }

  async cancelSession(id: string, orgId?: string) {
    const session = await this.ensureTenantSession(id, orgId);
    if (session.status === 'completed') {
      throw new BadRequestException('Cannot cancel a completed session');
    }
    return await this.sessionRepository.update(id, {
      status: 'cancelled',
      updatedAt: new Date(),
    });
  }
}
