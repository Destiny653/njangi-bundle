import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
  HttpException,
  Inject,
  ForbiddenException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, count, desc, eq } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { MemberRepository } from './member.repository';
import { CreateMemberDto, UpdateMemberDto } from './dto/member.dto';
import { UserRepository } from '../user/user.repository';

@Injectable()
export class MemberService {
  constructor(
    private readonly memberRepository: MemberRepository,
    private readonly userRepository: UserRepository,
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async create(organisationId: string, createMemberDto: CreateMemberDto) {
    try {
      // Enforce subscription plan maxMembers entitlement on backend
      const [sub] = await this.db
        .select({
          maxMembers: schema.subscriptionPlans.maxMembers,
          status: schema.organisationSubscriptions.status,
        })
        .from(schema.organisationSubscriptions)
        .innerJoin(
          schema.subscriptionPlans,
          eq(schema.organisationSubscriptions.planId, schema.subscriptionPlans.id),
        )
        .where(eq(schema.organisationSubscriptions.organisationId, organisationId))
        .limit(1);

      if (sub?.maxMembers) {
        const [{ total }] = await this.db
          .select({ total: count() })
          .from(schema.members)
          .where(eq(schema.members.organisationId, organisationId));
        if (Number(total) >= sub.maxMembers) {
          throw new ForbiddenException(
            `Organisation has reached its subscription limit of ${sub.maxMembers} members`,
          );
        }
      }

      let userId = createMemberDto.userId;

      if (!userId) {
        if (!createMemberDto.email && !createMemberDto.phone) {
          throw new BadRequestException(
            'If userId is not provided, email or phone is required',
          );
        }

        if (createMemberDto.email) {
          const existingUser = await this.userRepository.findByEmail(
            createMemberDto.email.trim().toLowerCase(),
          );
          if (existingUser) {
            userId = existingUser.id;
          }
        }

        if (!userId && createMemberDto.phone) {
          const existingUser = await this.userRepository.findByPhone(
            createMemberDto.phone.trim(),
          );
          if (existingUser) {
            userId = existingUser.id;
          }
        }

        if (!userId) {
          if (!createMemberDto.name) {
            throw new BadRequestException(
              'Name is required when creating a new user',
            );
          }

          const code =
            'USR-' +
            Math.random().toString(36).substring(2, 8).toUpperCase() +
            Date.now().toString(36).slice(-4).toUpperCase();

          const newUser = await this.userRepository.create({
            name: createMemberDto.name.trim(),
            email: createMemberDto.email?.trim().toLowerCase() || null,
            phone: createMemberDto.phone?.trim() || null,
            code,
            isVerified: false,
          });
          userId = newUser.id;
        }
      }

      const existing = await this.memberRepository.findMemberInOrganisation(
        userId,
        organisationId,
      );

      if (existing) {
        throw new ConflictException(
          'User is already a member of this organisation',
        );
      }

      const [{ total: existingCount }] = await this.db
        .select({ total: count() })
        .from(schema.members)
        .where(eq(schema.members.organisationId, organisationId));

      const memberCode = `MEM-${String(Number(existingCount) + 1).padStart(3, '0')}`;

      const member = await this.memberRepository.create({
        userId,
        organisationId,
        memberCode,
        role: createMemberDto.role || 'member',
        permissions: createMemberDto.permissions || [],
        alias: createMemberDto.alias || createMemberDto.name,
        department: createMemberDto.department,
        branch: createMemberDto.branch,
        emergencyContact: createMemberDto.emergencyContact,
        nextOfKin: createMemberDto.nextOfKin,
        status: 'active',
      });

      // Automatically provision member accounts for existing active funds
      const orgFunds = await this.db
        .select()
        .from(schema.funds)
        .where(eq(schema.funds.organisationId, organisationId));

      for (const fund of orgFunds) {
        const accountNumber = `NJ${Math.floor(10000000 + Math.random() * 90000000)}`;
        await this.db.insert(schema.accounts).values({
          organisationId,
          memberId: member.id,
          fundId: fund.id,
          accountNumber,
          balance: '0',
          openingBalance: '0',
          targetAmount: fund.targetAmount || null,
        });
      }

      await this.db.insert(schema.activityLogs).values({
        organisationId,
        actorMemberId: member.id,
        actorName: createMemberDto.name || createMemberDto.alias || memberCode,
        eventType: 'member.added',
        entityType: 'member',
        entityId: member.id,
        summary: `${createMemberDto.name || createMemberDto.alias || memberCode} joined the organization`,
      });

      return this.memberRepository.findByIdWithUser(member.id);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async findAll(organisationId: string) {
    try {
      return await this.memberRepository.findByOrganisation(organisationId);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async findOne(id: string, organisationId: string) {
    try {
      const member = await this.memberRepository.findByIdWithUser(id);

      if (!member) {
        throw new NotFoundException('Member not found');
      }

      if (member.organisationId !== organisationId) {
        throw new BadRequestException(
          'Member does not belong to this organisation',
        );
      }

      return member;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async getFinancialProfile(id: string, organisationId: string) {
    const member = await this.findOne(id, organisationId);

    const [accountRows, loanRows, txRows, obligationRows] = await Promise.all([
      this.db
        .select({
          id: schema.accounts.id,
          accountNumber: schema.accounts.accountNumber,
          balance: schema.accounts.balance,
          status: schema.accounts.status,
          fundId: schema.accounts.fundId,
          fundName: schema.funds.name,
          fundType: schema.funds.type,
        })
        .from(schema.accounts)
        .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
        .where(
          and(
            eq(schema.accounts.memberId, id),
            eq(schema.funds.organisationId, organisationId),
          ),
        ),
      this.db
        .select()
        .from(schema.loans)
        .where(
          and(
            eq(schema.loans.memberId, id),
            eq(schema.loans.organisationId, organisationId),
          ),
        )
        .orderBy(desc(schema.loans.createdAt)),
      this.db
        .select()
        .from(schema.transactions)
        .where(
          and(
            eq(schema.transactions.memberId, id),
            eq(schema.transactions.organisationId, organisationId),
          ),
        )
        .orderBy(desc(schema.transactions.createdAt))
        .limit(50),
      this.db
        .select()
        .from(schema.contributionObligations)
        .where(
          and(
            eq(schema.contributionObligations.memberId, id),
            eq(schema.contributionObligations.organisationId, organisationId),
          ),
        ),
    ]);

    const totalBalance = accountRows.reduce(
      (sum, a) => sum + Number(a.balance || 0),
      0,
    );
    const totalContributions = txRows
      .filter(
        (t) =>
          t.status === 'completed' &&
          (t.type === 'contribution' || t.type === 'deposit'),
      )
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const outstandingLoanPrincipal = loanRows
      .filter((l) =>
        ['active', 'disbursed', 'partially_repaid', 'overdue', 'in_default'].includes(
          l.status,
        ),
      )
      .reduce((sum, l) => sum + Number(l.outstandingPrincipal || 0), 0);

    const paidObligations = obligationRows.filter((o) => o.status === 'paid').length;
    const complianceRate =
      obligationRows.length > 0
        ? Math.round((paidObligations / obligationRows.length) * 100)
        : 100;

    return {
      member,
      summary: {
        totalSavings: totalBalance,
        totalContributions,
        outstandingLoanPrincipal,
        activeLoansCount: loanRows.filter((l) =>
          ['active', 'disbursed', 'partially_repaid', 'overdue'].includes(l.status),
        ).length,
        contributionCompliancePercent: complianceRate,
      },
      accounts: accountRows,
      loans: loanRows,
      recentTransactions: txRows,
      obligations: obligationRows,
    };
  }

  async update(
    id: string,
    organisationId: string,
    updateMemberDto: UpdateMemberDto,
  ) {
    try {
      const member = await this.findOne(id, organisationId);
      return await this.memberRepository.update(member.id, {
        ...(updateMemberDto as any),
        updatedAt: new Date(),
      });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async updatePermissions(
    id: string,
    organisationId: string,
    role: string,
    permissions?: string[],
    approvalLimit?: string,
  ) {
    try {
      const member = await this.findOne(id, organisationId);
      return await this.memberRepository.update(member.id, {
        role: role as any,
        ...(permissions ? { permissions } : {}),
        ...(approvalLimit !== undefined ? { approvalLimit } : {}),
        updatedAt: new Date(),
      });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async updateStatus(id: string, organisationId: string, status: string) {
    try {
      const member = await this.findOne(id, organisationId);
      return await this.memberRepository.update(member.id, {
        status: status as any,
        updatedAt: new Date(),
      });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async remove(id: string, organisationId: string) {
    try {
      const member = await this.findOne(id, organisationId);
      await this.memberRepository.remove(member.id);
      return { message: 'Member removed successfully' };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }
}
