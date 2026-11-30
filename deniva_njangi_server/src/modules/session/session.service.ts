import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  HttpException,
  BadRequestException,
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

  async generateCycle(organisationId: string, startDate: string) {
    try {
      // 1. Get Organisation to check frequency
      const organisation =
        await this.organisationRepository.findById(organisationId);
      if (!organisation) {
        throw new NotFoundException('Organisation not found');
      }

      // 2. Get all active members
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

      // 4. Save to DB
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

  async findOne(id: string) {
    try {
      const session = await this.sessionRepository.findById(id);
      if (!session) {
        throw new NotFoundException('Session not found');
      }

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

  async update(id: string, data: any) {
    try {
      return await this.sessionRepository.update(id, data);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async remove(id: string) {
    try {
      return await this.sessionRepository.remove(id);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }
  async assignBeneficiary(sessionId: string, data: AssignBeneficiaryDto) {
    try {
      const session = await this.sessionRepository.findById(sessionId);
      if (!session) {
        throw new NotFoundException('Session not found');
      }

      const member = await this.memberRepository.findById(data.beneficiaryId);
      if (!member) {
        throw new NotFoundException('Member not found');
      }

      await this.sessionRepository.update(sessionId, {
        beneficiaryId: data.beneficiaryId,
      });

      let estimatedPayout = 0;
      if (data.ruleId) {
        estimatedPayout = await this.disbursementService.calculate(
          data.ruleId,
          data.beneficiaryId,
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

  async startSession(id: string) {
    const session = await this.sessionRepository.findById(id);
    if (!session) throw new NotFoundException('Session not found');

    if (session.status !== 'scheduled') {
      throw new BadRequestException('Only scheduled sessions can be started');
    }

    return await this.sessionRepository.update(id, { status: 'ongoing' });
  }

  async completeSession(id: string) {
    const session = await this.sessionRepository.findById(id);
    if (!session) throw new NotFoundException('Session not found');

    if (session.status !== 'ongoing') {
      throw new BadRequestException('Only ongoing sessions can be completed');
    }

    // TODO: Ideally check if payout was done if required

    return await this.sessionRepository.update(id, { status: 'completed' });
  }

  async cancelSession(id: string) {
    const session = await this.sessionRepository.findById(id);
    if (!session) throw new NotFoundException('Session not found');

    if (session.status === 'completed') {
      throw new BadRequestException('Cannot cancel a completed session');
    }

    return await this.sessionRepository.update(id, { status: 'cancelled' });
  }
}
