import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, count, eq } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { FundRepository } from './fund.repository';
import { AccountRepository } from './account.repository';
import { MemberRepository } from '../member/member.repository';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class FundService {
  constructor(
    private readonly fundRepository: FundRepository,
    private readonly accountRepository: AccountRepository,
    private readonly memberRepository: MemberRepository,
    private readonly notificationService: NotificationService,
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async create(data: {
    organisationId: string;
    name: string;
    description?: string;
    type?: string;
    targetAmount?: string | number;
    minContribution?: string | number;
    maxContribution?: string | number;
    frequency?: string;
    isMandatory?: boolean;
    allowWithdrawals?: boolean;
    requiresWithdrawalApproval?: boolean;
    interestRate?: string | number;
    amount: string;
  }) {
    try {
      // Enforce plan entitlement for maxFunds
      const [sub] = await this.db
        .select({
          maxFunds: schema.subscriptionPlans.maxFunds,
        })
        .from(schema.organisationSubscriptions)
        .innerJoin(
          schema.subscriptionPlans,
          eq(schema.organisationSubscriptions.planId, schema.subscriptionPlans.id),
        )
        .where(
          eq(
            schema.organisationSubscriptions.organisationId,
            data.organisationId,
          ),
        )
        .limit(1);

      if (sub?.maxFunds) {
        const [{ total }] = await this.db
          .select({ total: count() })
          .from(schema.funds)
          .where(eq(schema.funds.organisationId, data.organisationId));
        if (Number(total) >= sub.maxFunds) {
          throw new ForbiddenException(
            `Organisation has reached its subscription limit of ${sub.maxFunds} funds`,
          );
        }
      }

      const fund = await this.fundRepository.create({
        organisationId: data.organisationId,
        name: data.name,
        description: data.description,
        type: (data.type as any) || 'social_savings',
        amount: String(data.amount),
        minContribution:
          data.minContribution !== undefined
            ? String(data.minContribution)
            : null,
        maxContribution:
          data.maxContribution !== undefined
            ? String(data.maxContribution)
            : null,
        targetAmount:
          data.targetAmount !== undefined ? String(data.targetAmount) : null,
        frequency: data.frequency || 'weekly',
        isMandatory: Boolean(data.isMandatory),
        allowWithdrawals: data.allowWithdrawals ?? true,
        requiresWithdrawalApproval: data.requiresWithdrawalApproval ?? true,
        interestRate:
          data.interestRate !== undefined ? String(data.interestRate) : '0',
      } as any);

      const members = await this.memberRepository.findByOrganisation(
        data.organisationId,
      );

      if (members.length > 0) {
        const accountData = members.map((member) => ({
          organisationId: data.organisationId,
          memberId: member.id,
          fundId: fund.id,
          balance: '0',
          openingBalance: '0',
          targetAmount:
            data.targetAmount !== undefined ? String(data.targetAmount) : null,
          accountNumber: '',
        }));
        await this.accountRepository.createMany(accountData);

        Promise.all(
          members.map((member) =>
            this.notificationService
              .create({
                userId: member.userId,
                organisationId: member.organisationId,
                title: 'New Fund Created',
                message: `A new fund "${fund.name}" has been created.`,
                type: 'fund',
              })
              .catch(() => null),
          ),
        );
      }

      await this.db.insert(schema.activityLogs).values({
        organisationId: data.organisationId,
        eventType: 'fund.created',
        entityType: 'fund',
        entityId: fund.id,
        summary: `Created fund "${fund.name}" (${fund.type})`,
      });

      return fund;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(error.message);
    }
  }

  async findAll(organisationId: string) {
    try {
      return await this.fundRepository.findByOrganisation(organisationId);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async findById(id: string, organisationId?: string) {
    try {
      const fund = await this.fundRepository.findById(id);
      if (!fund) return null;
      if (organisationId && fund.organisationId !== organisationId) {
        throw new ForbiddenException('Fund does not belong to this organisation');
      }
      return fund;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(error.message);
    }
  }

  async update(id: string, data: any, organisationId?: string) {
    try {
      const existing = await this.findById(id, organisationId);
      if (!existing) throw new NotFoundException('Fund not found');
      return await this.fundRepository.update(id, {
        ...data,
        updatedAt: new Date(),
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(error.message);
    }
  }

  async remove(id: string, organisationId?: string) {
    try {
      const existing = await this.findById(id, organisationId);
      if (!existing) throw new NotFoundException('Fund not found');

      const [{ total }] = await this.db
        .select({ total: count() })
        .from(schema.transactions)
        .where(eq(schema.transactions.fundId, id));
      if (Number(total) > 0) {
        throw new BadRequestException(
          'Cannot delete a fund with existing transactions. Archive or deactivate it instead.',
        );
      }

      await this.db.delete(schema.accounts).where(eq(schema.accounts.fundId, id));
      return await this.fundRepository.remove(id);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(error.message);
    }
  }

  async findAccountByNumber(accountNumber: string, organisationId?: string) {
    try {
      const account =
        await this.accountRepository.findByAccountNumber(accountNumber);
      if (!account) {
        throw new NotFoundException('Account not found');
      }
      if (organisationId) {
        const [member] = await this.db
          .select({ organisationId: schema.members.organisationId })
          .from(schema.members)
          .where(
            and(
              eq(schema.members.id, account.memberId),
              eq(schema.members.organisationId, organisationId),
            ),
          )
          .limit(1);
        if (!member) {
          throw new ForbiddenException('Account does not belong to this organisation');
        }
      }
      return account;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(error.message);
    }
  }
}
