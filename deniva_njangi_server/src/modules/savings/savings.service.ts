import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, count, desc, eq, inArray } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { AccountingService } from '../accounting/accounting.service';
import { ActivityService } from '../activity/activity.service';
import { DocumentService } from '../document/document.service';
import { NotificationService } from '../notification/notification.service';
import {
  formatMinorUnits,
  generateUniqueReference,
  parseMoneyToMinorUnits,
} from '../../common/finance/money.util';

const SAVINGS_FUND_TYPES = [
  'social_savings',
  'voluntary_savings',
  'target_savings',
  'fixed_savings',
  'emergency_fund',
  'investment_fund',
  'welfare_fund',
] as const;

@Injectable()
export class SavingsService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly accountingService: AccountingService,
    private readonly activityService: ActivityService,
    private readonly documentService: DocumentService,
    private readonly notificationService: NotificationService,
  ) {}

  async listProducts(organisationId: string) {
    return this.db
      .select()
      .from(schema.funds)
      .where(
        and(
          eq(schema.funds.organisationId, organisationId),
          inArray(schema.funds.type, [...SAVINGS_FUND_TYPES]),
        ),
      )
      .orderBy(desc(schema.funds.createdAt));
  }

  async createProduct(
    organisationId: string,
    dto: {
      name: string;
      description?: string;
      type?: (typeof SAVINGS_FUND_TYPES)[number];
      amount?: string | number;
      minContribution?: string | number;
      maxContribution?: string | number;
      targetAmount?: string | number;
      frequency?: string;
      isMandatory?: boolean;
      allowWithdrawals?: boolean;
      requiresWithdrawalApproval?: boolean;
      minDurationDays?: number;
      interestRate?: string | number;
      maturityDate?: string;
    },
    actor: any,
  ) {
    const [org] = await this.db
      .select()
      .from(schema.organisations)
      .where(eq(schema.organisations.id, organisationId))
      .limit(1);

    if (!org) throw new NotFoundException('Organisation not found');

    const [plan] = await this.db
      .select()
      .from(schema.subscriptionPlans)
      .where(eq(schema.subscriptionPlans.code, org.planCode || 'free'))
      .limit(1);

    if (plan?.maxFunds) {
      const [fundCount] = await this.db
        .select({ total: count() })
        .from(schema.funds)
        .where(eq(schema.funds.organisationId, organisationId));
      if (Number(fundCount?.total ?? 0) >= plan.maxFunds) {
        throw new ForbiddenException(
          `Your current plan allows up to ${plan.maxFunds} funds/products. Upgrade your plan to add more.`,
        );
      }
    }

    const [created] = await this.db
      .insert(schema.funds)
      .values({
        organisationId,
        name: dto.name.trim(),
        description: dto.description || null,
        type: dto.type || 'voluntary_savings',
        currency: ((org.settings as any)?.currency as string) || 'XAF',
        amount: String(dto.amount ?? dto.minContribution ?? 5000),
        minContribution:
          dto.minContribution !== undefined ? String(dto.minContribution) : null,
        maxContribution:
          dto.maxContribution !== undefined ? String(dto.maxContribution) : null,
        targetAmount:
          dto.targetAmount !== undefined ? String(dto.targetAmount) : null,
        frequency: dto.frequency || 'monthly',
        isMandatory: Boolean(dto.isMandatory),
        allowWithdrawals: dto.allowWithdrawals ?? true,
        requiresWithdrawalApproval: dto.requiresWithdrawalApproval ?? true,
        minDurationDays: Number(dto.minDurationDays || 0),
        interestRate: String(dto.interestRate ?? 0),
        maturityDate: dto.maturityDate ? new Date(dto.maturityDate) : null,
        status: 'active',
        isDemo: org.isDemo,
      })
      .returning();

    // Auto-provision accounts for active org members
    const orgMembers = await this.db
      .select()
      .from(schema.members)
      .where(
        and(
          eq(schema.members.organisationId, organisationId),
          eq(schema.members.status, 'active'),
        ),
      );

    if (orgMembers.length > 0) {
      await this.db.insert(schema.accounts).values(
        orgMembers.map((m) => ({
          organisationId,
          memberId: m.id,
          fundId: created.id,
          accountNumber: generateUniqueReference('ACC'),
          status: 'active',
          openingBalance: '0',
          balance: '0',
          interestEarned: '0',
          targetAmount: created.targetAmount,
          isDemo: org.isDemo,
        })),
      );
    }

    await this.activityService.record({
      organisationId,
      actorUserId: actor?.userId || actor?.sub,
      actorName: actor?.name || 'Admin',
      eventType: 'savings_product.created',
      entityType: 'fund',
      entityId: created.id,
      summary: `Created savings product "${created.name}"`,
      isDemo: org.isDemo,
    });

    return created;
  }

  async listAccounts(organisationId: string, memberId?: string) {
    const filters = [eq(schema.accounts.organisationId, organisationId)];
    if (memberId) {
      filters.push(eq(schema.accounts.memberId, memberId));
    }

    return this.db
      .select({
        id: schema.accounts.id,
        accountNumber: schema.accounts.accountNumber,
        status: schema.accounts.status,
        openingBalance: schema.accounts.openingBalance,
        balance: schema.accounts.balance,
        interestEarned: schema.accounts.interestEarned,
        targetAmount: schema.accounts.targetAmount,
        createdAt: schema.accounts.createdAt,
        memberId: schema.members.id,
        memberCode: schema.members.memberCode,
        memberRole: schema.members.role,
        memberName: schema.users.name,
        memberEmail: schema.users.email,
        fundId: schema.funds.id,
        fundName: schema.funds.name,
        fundType: schema.funds.type,
        currency: schema.funds.currency,
        interestRate: schema.funds.interestRate,
        allowWithdrawals: schema.funds.allowWithdrawals,
      })
      .from(schema.accounts)
      .innerJoin(schema.members, eq(schema.accounts.memberId, schema.members.id))
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
      .where(and(...filters))
      .orderBy(desc(schema.accounts.updatedAt));
  }

  async deposit(
    organisationId: string,
    dto: {
      memberId?: string;
      fundId: string;
      amount: string | number;
      channel?:
        | 'mobile_money'
        | 'physical_cash'
        | 'bank_transfer'
        | 'online_payment'
        | 'card'
        | 'other';
      description?: string;
      idempotencyKey?: string;
    },
    actor: any,
  ) {
    const targetMemberId =
      actor?.role === 'member' ? actor.memberId : dto.memberId || actor?.memberId;
    if (!targetMemberId) {
      throw new BadRequestException('memberId is required for savings deposit');
    }

    const amountMinor = parseMoneyToMinorUnits(dto.amount);
    if (amountMinor <= 0) {
      throw new BadRequestException('Deposit amount must be greater than zero');
    }

    if (dto.idempotencyKey) {
      const [existingTx] = await this.db
        .select()
        .from(schema.transactions)
        .where(
          and(
            eq(schema.transactions.organisationId, organisationId),
            eq(schema.transactions.idempotencyKey, dto.idempotencyKey),
          ),
        )
        .limit(1);
      if (existingTx) return existingTx;
    }

    const [fund] = await this.db
      .select()
      .from(schema.funds)
      .where(
        and(
          eq(schema.funds.id, dto.fundId),
          eq(schema.funds.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!fund) throw new NotFoundException('Savings fund not found');
    if (fund.status !== 'active') {
      throw new BadRequestException('Savings product is not active');
    }

    if (
      fund.minContribution &&
      amountMinor < parseMoneyToMinorUnits(fund.minContribution)
    ) {
      throw new BadRequestException(
        `Minimum deposit for ${fund.name} is ${fund.minContribution} ${fund.currency}`,
      );
    }
    if (
      fund.maxContribution &&
      amountMinor > parseMoneyToMinorUnits(fund.maxContribution)
    ) {
      throw new BadRequestException(
        `Maximum deposit for ${fund.name} is ${fund.maxContribution} ${fund.currency}`,
      );
    }

    const [member] = await this.db
      .select({
        member: schema.members,
        userName: schema.users.name,
      })
      .from(schema.members)
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .where(
        and(
          eq(schema.members.id, targetMemberId),
          eq(schema.members.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!member) throw new NotFoundException('Member not found');

    const channel = dto.channel || 'physical_cash';
    const amountStr = formatMinorUnits(amountMinor);

    return this.db.transaction(async (tx) => {
      let [account] = await tx
        .select()
        .from(schema.accounts)
        .where(
          and(
            eq(schema.accounts.memberId, targetMemberId),
            eq(schema.accounts.fundId, fund.id),
          ),
        )
        .limit(1);

      if (!account) {
        const [createdAcc] = await tx
          .insert(schema.accounts)
          .values({
            organisationId,
            memberId: targetMemberId,
            fundId: fund.id,
            accountNumber: generateUniqueReference('ACC'),
            status: 'active',
            openingBalance: '0',
            balance: '0',
            interestEarned: '0',
            targetAmount: fund.targetAmount,
            isDemo: fund.isDemo,
          })
          .returning();
        account = createdAcc;
      }

      if (account.status !== 'active') {
        throw new ForbiddenException(
          `Account ${account.accountNumber} is ${account.status} and cannot accept deposits`,
        );
      }

      const newBalanceMinor =
        parseMoneyToMinorUnits(account.balance) + amountMinor;

      await tx
        .update(schema.accounts)
        .set({
          balance: formatMinorUnits(newBalanceMinor),
          updatedAt: new Date(),
        })
        .where(eq(schema.accounts.id, account.id));

      const reference = generateUniqueReference('SAV');
      const [createdTx] = await tx
        .insert(schema.transactions)
        .values({
          organisationId,
          reference,
          memberId: targetMemberId,
          fundId: fund.id,
          accountId: account.id,
          amount: amountStr,
          currency: fund.currency,
          type: 'deposit',
          channel: channel as any,
          status: 'completed',
          idempotencyKey: dto.idempotencyKey || null,
          recordedBy: actor?.userId || actor?.sub || null,
          approvedBy: actor?.userId || actor?.sub || null,
          approvedAt: new Date(),
          description: dto.description || `Savings deposit to ${fund.name}`,
          isDemo: fund.isDemo,
        })
        .returning();

      const assetSubType =
        await this.accountingService.getChannelAssetSubType(channel);
      const assetAcc = await this.accountingService.getAccountBySubType(
        organisationId,
        assetSubType,
        tx as any,
      );
      const savingsLiabilityAcc =
        await this.accountingService.getAccountBySubType(
          organisationId,
          'member_savings',
          tx as any,
        );

      await this.accountingService.postJournalEntry({
        organisationId,
        sourceType: 'savings_deposit',
        sourceId: createdTx.id,
        description: `Savings deposit (${fund.name}) - ${member.userName}`,
        createdBy: actor?.userId || actor?.sub,
        lines: [
          {
            accountId: assetAcc.id,
            debit: amountStr,
            memberId: targetMemberId,
            fundId: fund.id,
          },
          {
            accountId: savingsLiabilityAcc.id,
            credit: amountStr,
            memberId: targetMemberId,
            fundId: fund.id,
          },
        ],
        isDemo: fund.isDemo,
        tx: tx as any,
      });

      const receipt = await this.documentService.issueDocument(
        {
          organisationId,
          documentType: 'deposit_slip',
          entityType: 'transaction',
          entityId: createdTx.id,
          memberId: targetMemberId,
          title: `Deposit Receipt - ${fund.name}`,
          amount: amountStr,
          currency: fund.currency,
          payload: {
            reference,
            memberName: member.userName,
            accountNumber: account.accountNumber,
            fundName: fund.name,
            amount: amountStr,
            newBalance: formatMinorUnits(newBalanceMinor),
            channel,
          },
          issuedBy: actor?.userId || actor?.sub,
          isDemo: fund.isDemo,
        },
        tx as any,
      );

      await this.activityService.record(
        {
          organisationId,
          actorUserId: actor?.userId || actor?.sub,
          actorMemberId: targetMemberId,
          actorName: actor?.name || member.userName,
          eventType: 'savings.deposit',
          entityType: 'transaction',
          entityId: createdTx.id,
          summary: `${member.userName} deposited ${amountStr} ${fund.currency} into ${fund.name}`,
          isDemo: fund.isDemo,
        },
        tx as any,
      );

      await this.notificationService.create({
        userId: member.member.userId,
        organisationId,
        title: 'Savings Deposit Confirmed',
        message: `Your deposit of ${amountStr} ${fund.currency} into ${fund.name} (${reference}) is confirmed.`,
        type: 'transaction',
      });

      return { transaction: createdTx, receipt, accountBalance: formatMinorUnits(newBalanceMinor) };
    });
  }

  async requestWithdrawal(
    organisationId: string,
    dto: {
      memberId?: string;
      fundId: string;
      amount: string | number;
      channel?: 'mobile_money' | 'physical_cash' | 'bank_transfer';
      description?: string;
    },
    actor: any,
  ) {
    const targetMemberId =
      actor?.role === 'member' ? actor.memberId : dto.memberId || actor?.memberId;
    if (!targetMemberId) {
      throw new BadRequestException('memberId is required for withdrawal');
    }

    const amountMinor = parseMoneyToMinorUnits(dto.amount);
    if (amountMinor <= 0) {
      throw new BadRequestException('Withdrawal amount must be positive');
    }

    const [fund] = await this.db
      .select()
      .from(schema.funds)
      .where(
        and(
          eq(schema.funds.id, dto.fundId),
          eq(schema.funds.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!fund) throw new NotFoundException('Fund not found');
    if (!fund.allowWithdrawals) {
      throw new ForbiddenException(`Withdrawals are not allowed from ${fund.name}`);
    }

    const [account] = await this.db
      .select()
      .from(schema.accounts)
      .where(
        and(
          eq(schema.accounts.memberId, targetMemberId),
          eq(schema.accounts.fundId, fund.id),
        ),
      )
      .limit(1);

    if (!account) throw new NotFoundException('Member savings account not found');
    if (account.status !== 'active') {
      throw new ForbiddenException(`Account is ${account.status}`);
    }

    if (fund.minDurationDays > 0) {
      const ageDays = Math.floor(
        (Date.now() - new Date(account.createdAt).getTime()) / 86400000,
      );
      if (ageDays < fund.minDurationDays) {
        throw new ForbiddenException(
          `Minimum holding duration of ${fund.minDurationDays} days not yet met`,
        );
      }
    }

    const balanceMinor = parseMoneyToMinorUnits(account.balance);
    if (balanceMinor < amountMinor) {
      throw new BadRequestException('Insufficient savings balance for withdrawal');
    }

    const amountStr = formatMinorUnits(amountMinor);
    const channel = dto.channel || 'physical_cash';
    const requiresApproval =
      fund.requiresWithdrawalApproval || actor?.role === 'member';

    if (requiresApproval) {
      return this.db.transaction(async (tx) => {
        const reference = generateUniqueReference('WDR');
        const [pendingTx] = await tx
          .insert(schema.transactions)
          .values({
            organisationId,
            reference,
            memberId: targetMemberId,
            fundId: fund.id,
            accountId: account.id,
            amount: amountStr,
            currency: fund.currency,
            type: 'withdrawal',
            channel: channel as any,
            status: 'pending',
            recordedBy: actor?.userId || actor?.sub || null,
            description: dto.description || `Withdrawal request from ${fund.name}`,
            isDemo: fund.isDemo,
          })
          .returning();

        const [approval] = await tx
          .insert(schema.approvalRequests)
          .values({
            organisationId,
            requestType: 'withdrawal',
            entityId: pendingTx.id,
            requestedByUserId: actor?.userId || actor?.sub || null,
            requestedByMemberId: targetMemberId,
            amount: amountStr,
            status: 'pending',
            notes: dto.description || `Withdrawal from ${fund.name}`,
            payload: {
              transactionId: pendingTx.id,
              accountId: account.id,
              fundId: fund.id,
              channel,
            },
            isDemo: fund.isDemo,
          })
          .returning();

        await this.activityService.record(
          {
            organisationId,
            actorUserId: actor?.userId || actor?.sub,
            actorMemberId: targetMemberId,
            actorName: actor?.name || 'Member',
            eventType: 'savings.withdrawal_requested',
            entityType: 'approval_request',
            entityId: approval.id,
            summary: `Submitted withdrawal request of ${amountStr} ${fund.currency} from ${fund.name}`,
            isDemo: fund.isDemo,
          },
          tx as any,
        );

        return {
          status: 'pending_approval',
          transaction: pendingTx,
          approvalRequest: approval,
        };
      });
    }

    return this.executeWithdrawalSettlement(
      organisationId,
      {
        accountId: account.id,
        memberId: targetMemberId,
        fundId: fund.id,
        amountStr,
        channel,
        description: dto.description,
      },
      actor,
    );
  }

  async executeWithdrawalSettlement(
    organisationId: string,
    params: {
      existingTransactionId?: string;
      accountId: string;
      memberId: string;
      fundId: string;
      amountStr: string;
      channel: string;
      description?: string;
    },
    actor: any,
    outerTx?: NodePgDatabase<typeof schema>,
  ) {
    const run = async (tx: NodePgDatabase<typeof schema>) => {
      const [account] = await tx
        .select()
        .from(schema.accounts)
        .where(
          and(
            eq(schema.accounts.id, params.accountId),
            eq(schema.accounts.organisationId, organisationId),
          ),
        )
        .limit(1);

      if (!account) throw new NotFoundException('Account not found');
      const currentMinor = parseMoneyToMinorUnits(account.balance);
      const withdrawMinor = parseMoneyToMinorUnits(params.amountStr);
      if (currentMinor < withdrawMinor) {
        throw new BadRequestException('Insufficient balance for withdrawal settlement');
      }

      const [fund] = await tx
        .select()
        .from(schema.funds)
        .where(eq(schema.funds.id, params.fundId))
        .limit(1);

      const newBalance = formatMinorUnits(currentMinor - withdrawMinor);
      await tx
        .update(schema.accounts)
        .set({ balance: newBalance, updatedAt: new Date() })
        .where(eq(schema.accounts.id, account.id));

      let txRecord: typeof schema.transactions.$inferSelect;
      if (params.existingTransactionId) {
        const [updated] = await tx
          .update(schema.transactions)
          .set({
            status: 'completed',
            approvedBy: actor?.userId || actor?.sub || null,
            approvedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(schema.transactions.id, params.existingTransactionId))
          .returning();
        txRecord = updated;
      } else {
        const [inserted] = await tx
          .insert(schema.transactions)
          .values({
            organisationId,
            reference: generateUniqueReference('WDR'),
            memberId: params.memberId,
            fundId: params.fundId,
            accountId: account.id,
            amount: params.amountStr,
            currency: fund?.currency || 'XAF',
            type: 'withdrawal',
            channel: params.channel as any,
            status: 'completed',
            recordedBy: actor?.userId || actor?.sub || null,
            approvedBy: actor?.userId || actor?.sub || null,
            approvedAt: new Date(),
            description: params.description || `Withdrawal from ${fund?.name || 'Savings'}`,
            isDemo: Boolean(fund?.isDemo),
          })
          .returning();
        txRecord = inserted;
      }

      const assetSubType = await this.accountingService.getChannelAssetSubType(
        params.channel,
      );
      const assetAcc = await this.accountingService.getAccountBySubType(
        organisationId,
        assetSubType,
        tx as any,
      );
      const savingsLiabilityAcc =
        await this.accountingService.getAccountBySubType(
          organisationId,
          'member_savings',
          tx as any,
        );

      await this.accountingService.postJournalEntry({
        organisationId,
        sourceType: 'savings_withdrawal',
        sourceId: txRecord.id,
        description: `Savings withdrawal (${fund?.name || 'Savings'})`,
        createdBy: actor?.userId || actor?.sub,
        approvedBy: actor?.userId || actor?.sub,
        lines: [
          {
            accountId: savingsLiabilityAcc.id,
            debit: params.amountStr,
            memberId: params.memberId,
            fundId: params.fundId,
          },
          {
            accountId: assetAcc.id,
            credit: params.amountStr,
            memberId: params.memberId,
            fundId: params.fundId,
          },
        ],
        isDemo: Boolean(fund?.isDemo),
        tx: tx as any,
      });

      const receipt = await this.documentService.issueDocument(
        {
          organisationId,
          documentType: 'withdrawal_receipt',
          entityType: 'transaction',
          entityId: txRecord.id,
          memberId: params.memberId,
          title: `Withdrawal Receipt - ${fund?.name || 'Savings'}`,
          amount: params.amountStr,
          currency: fund?.currency || 'XAF',
          payload: {
            reference: txRecord.reference,
            accountNumber: account.accountNumber,
            amount: params.amountStr,
            remainingBalance: newBalance,
            channel: params.channel,
          },
          issuedBy: actor?.userId || actor?.sub,
          isDemo: Boolean(fund?.isDemo),
        },
        tx as any,
      );

      return { transaction: txRecord, receipt, accountBalance: newBalance };
    };

    if (outerTx) return run(outerTx);
    return this.db.transaction((tx) => run(tx as any));
  }

  async transferBetweenAccounts(
    organisationId: string,
    dto: {
      sourceAccountId: string;
      destinationAccountId: string;
      amount: string | number;
      description?: string;
    },
    actor: any,
  ) {
    if (dto.sourceAccountId === dto.destinationAccountId) {
      throw new BadRequestException('Source and destination accounts must differ');
    }

    const amountMinor = parseMoneyToMinorUnits(dto.amount);
    if (amountMinor <= 0) {
      throw new BadRequestException('Transfer amount must be positive');
    }
    const amountStr = formatMinorUnits(amountMinor);

    return this.db.transaction(async (tx) => {
      const [source] = await tx
        .select()
        .from(schema.accounts)
        .where(
          and(
            eq(schema.accounts.id, dto.sourceAccountId),
            eq(schema.accounts.organisationId, organisationId),
          ),
        )
        .limit(1);

      const [dest] = await tx
        .select()
        .from(schema.accounts)
        .where(
          and(
            eq(schema.accounts.id, dto.destinationAccountId),
            eq(schema.accounts.organisationId, organisationId),
          ),
        )
        .limit(1);

      if (!source || !dest) {
        throw new NotFoundException('Account not found within organisation');
      }
      if (actor?.role === 'member' && source.memberId !== actor.memberId) {
        throw new ForbiddenException('You can only transfer from your own account');
      }
      if (source.status !== 'active' || dest.status !== 'active') {
        throw new ForbiddenException('Both accounts must be active for transfer');
      }

      const sourceBal = parseMoneyToMinorUnits(source.balance);
      if (sourceBal < amountMinor) {
        throw new BadRequestException('Insufficient balance in source account');
      }

      const destBal = parseMoneyToMinorUnits(dest.balance);
      await tx
        .update(schema.accounts)
        .set({
          balance: formatMinorUnits(sourceBal - amountMinor),
          updatedAt: new Date(),
        })
        .where(eq(schema.accounts.id, source.id));

      await tx
        .update(schema.accounts)
        .set({
          balance: formatMinorUnits(destBal + amountMinor),
          updatedAt: new Date(),
        })
        .where(eq(schema.accounts.id, dest.id));

      const [transferTx] = await tx
        .insert(schema.transactions)
        .values({
          organisationId,
          reference: generateUniqueReference('TRF'),
          memberId: source.memberId,
          fundId: source.fundId,
          accountId: source.id,
          destinationAccountId: dest.id,
          amount: amountStr,
          currency: 'XAF',
          type: 'transfer',
          channel: 'internal_transfer',
          status: 'completed',
          recordedBy: actor?.userId || actor?.sub || null,
          description:
            dto.description ||
            `Internal transfer ${source.accountNumber} -> ${dest.accountNumber}`,
          isDemo: source.isDemo,
        })
        .returning();

      const savingsAcc = await this.accountingService.getAccountBySubType(
        organisationId,
        'member_savings',
        tx as any,
      );

      await this.accountingService.postJournalEntry({
        organisationId,
        sourceType: 'account_transfer',
        sourceId: transferTx.id,
        description: `Account transfer ${source.accountNumber} -> ${dest.accountNumber}`,
        createdBy: actor?.userId || actor?.sub,
        lines: [
          {
            accountId: savingsAcc.id,
            debit: amountStr,
            memberId: source.memberId,
            fundId: source.fundId,
          },
          {
            accountId: savingsAcc.id,
            credit: amountStr,
            memberId: dest.memberId,
            fundId: dest.fundId,
          },
        ],
        isDemo: source.isDemo,
        tx: tx as any,
      });

      await this.activityService.record(
        {
          organisationId,
          actorUserId: actor?.userId || actor?.sub,
          actorName: actor?.name || 'User',
          eventType: 'savings.transfer',
          entityType: 'transaction',
          entityId: transferTx.id,
          summary: `Transferred ${amountStr} from ${source.accountNumber} to ${dest.accountNumber}`,
          isDemo: source.isDemo,
        },
        tx as any,
      );

      return transferTx;
    });
  }
}
