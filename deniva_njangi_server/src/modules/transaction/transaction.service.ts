import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, eq } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { TransactionQueryDto } from './dto/transaction-query.dto';
import { TransactionRepository } from './transaction.repository';
import { FundService } from '../fund/fund.service';
import { MemberRepository } from '../member/member.repository';
import { NotificationService } from '../notification/notification.service';
import { AccountRepository } from '../fund/account.repository';
import { SessionRepository } from '../session/session.repository';
import { AccountingService } from '../accounting/accounting.service';
import { ActivityService } from '../activity/activity.service';
import { DocumentService } from '../document/document.service';
import {
  formatMinorUnits,
  generateUniqueReference,
  parseMoneyToMinorUnits,
} from '../../common/finance/money.util';

@Injectable()
export class TransactionService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly transactionRepository: TransactionRepository,
    private readonly fundService: FundService,
    private readonly memberRepository: MemberRepository,
    private readonly notificationService: NotificationService,
    private readonly accountRepository: AccountRepository,
    @Inject(forwardRef(() => SessionRepository))
    private readonly sessionRepository: SessionRepository,
    private readonly accountingService: AccountingService,
    private readonly activityService: ActivityService,
    private readonly documentService: DocumentService,
  ) {}

  async create(
    data: CreateTransactionDto & {
      organisationId?: string;
      idempotencyKey?: string;
      description?: string;
      notes?: string;
    },
    actor?: any,
  ) {
    try {
      const member = await this.memberRepository.findById(data.memberId);
      if (!member) throw new NotFoundException('Member not found');

      const organisationId =
        actor?.orgId || data.organisationId || member.organisationId;
      if (member.organisationId !== organisationId) {
        throw new ForbiddenException('Member does not belong to this organisation');
      }

      if (actor?.role === 'member' && actor.memberId !== member.id) {
        throw new ForbiddenException('Members can only initiate their own transactions');
      }

      const fund = await this.fundService.findById(data.fundId);
      if (!fund || fund.organisationId !== organisationId) {
        throw new NotFoundException('Fund not found in this organisation');
      }

      const amountMinor = parseMoneyToMinorUnits(data.amount);
      if (amountMinor <= 0) {
        throw new BadRequestException('Transaction amount must be positive');
      }
      const amountStr = formatMinorUnits(amountMinor);

      if (data.idempotencyKey) {
        const [existing] = await this.db
          .select()
          .from(schema.transactions)
          .where(
            and(
              eq(schema.transactions.organisationId, organisationId),
              eq(schema.transactions.idempotencyKey, data.idempotencyKey),
            ),
          )
          .limit(1);
        if (existing) return existing;
      }

      const txType = data.type || 'deposit';
      const channel = data.channel || 'physical_cash';

      if (txType === 'deposit' && fund.type === 'njangi_rotating') {
        const expectedMinor = parseMoneyToMinorUnits(fund.amount);
        if (expectedMinor > 0 && amountMinor !== expectedMinor) {
          throw new BadRequestException(
            `Deposit amount must match Njangi fund contribution (${fund.amount} ${fund.currency})`,
          );
        }
      }

      const requiresApproval =
        txType === 'withdrawal' &&
        (fund.requiresWithdrawalApproval || actor?.role === 'member');
      const status = requiresApproval ? 'pending' : 'completed';

      return await this.db.transaction(async (tx) => {
        let account = await this.accountRepository.findAccount(
          data.memberId,
          data.fundId,
        );
        if (!account) {
          const [createdAcc] = await tx
            .insert(schema.accounts)
            .values({
              organisationId,
              memberId: data.memberId,
              fundId: data.fundId,
              accountNumber: generateUniqueReference('ACC'),
              status: 'active',
              openingBalance: '0',
              balance: '0',
              interestEarned: '0',
              isDemo: fund.isDemo,
            })
            .returning();
          account = createdAcc;
        }

        if (txType === 'withdrawal') {
          const currentBal = parseMoneyToMinorUnits(account.balance);
          if (currentBal < amountMinor) {
            throw new BadRequestException('Insufficient account balance for withdrawal');
          }
        }

        const reference = generateUniqueReference('TXN');
        const [createdTx] = await tx
          .insert(schema.transactions)
          .values({
            organisationId,
            reference,
            memberId: data.memberId,
            fundId: data.fundId,
            accountId: account.id,
            sessionId: data.sessionId || null,
            amount: amountStr,
            currency: fund.currency || 'XAF',
            type: txType as any,
            channel: channel as any,
            status: status as any,
            idempotencyKey: data.idempotencyKey || null,
            recordedBy: actor?.userId || actor?.sub || null,
            approvedBy:
              status === 'completed' ? actor?.userId || actor?.sub || null : null,
            approvedAt: status === 'completed' ? new Date() : null,
            description:
              data.description ||
              data.notes ||
              `${txType.replace(/_/g, ' ')} for ${fund.name}`,
            isDemo: fund.isDemo,
          })
          .returning();

        if (status === 'completed') {
          const currentMinor = parseMoneyToMinorUnits(account.balance);
          let nextMinor = currentMinor;
          if (
            txType === 'deposit' ||
            txType === 'contribution' ||
            txType === 'refund' ||
            txType === 'interest'
          ) {
            nextMinor += amountMinor;
          } else if (
            txType === 'withdrawal' ||
            txType === 'payout' ||
            txType === 'benefit'
          ) {
            nextMinor = Math.max(0, nextMinor - amountMinor);
          }

          await tx
            .update(schema.accounts)
            .set({
              balance: formatMinorUnits(nextMinor),
              updatedAt: new Date(),
            })
            .where(eq(schema.accounts.id, account.id));

          // Post balanced double-entry accounting journal
          const assetSubType =
            await this.accountingService.getChannelAssetSubType(channel);
          const assetAcc = await this.accountingService.getAccountBySubType(
            organisationId,
            assetSubType,
            tx as any,
          );
          const creditSubType =
            txType === 'contribution'
              ? 'njangi_obligations'
              : txType === 'fine' || txType === 'penalty'
                ? 'penalties'
                : txType === 'fee'
                  ? 'admin_fees'
                  : 'member_savings';
          const counterAcc = await this.accountingService.getAccountBySubType(
            organisationId,
            creditSubType,
            tx as any,
          );

          const isInflow = [
            'deposit',
            'contribution',
            'fine',
            'penalty',
            'fee',
            'refund',
          ].includes(txType);

          await this.accountingService.postJournalEntry({
            organisationId,
            sourceType: `transaction_${txType}`,
            sourceId: createdTx.id,
            description: createdTx.description || `${txType} (${reference})`,
            createdBy: actor?.userId || actor?.sub,
            approvedBy: actor?.userId || actor?.sub,
            lines: isInflow
              ? [
                  {
                    accountId: assetAcc.id,
                    debit: amountStr,
                    memberId: data.memberId,
                    fundId: data.fundId,
                  },
                  {
                    accountId: counterAcc.id,
                    credit: amountStr,
                    memberId: data.memberId,
                    fundId: data.fundId,
                  },
                ]
              : [
                  {
                    accountId: counterAcc.id,
                    debit: amountStr,
                    memberId: data.memberId,
                    fundId: data.fundId,
                  },
                  {
                    accountId: assetAcc.id,
                    credit: amountStr,
                    memberId: data.memberId,
                    fundId: data.fundId,
                  },
                ],
            isDemo: fund.isDemo,
            tx: tx as any,
          });

          await this.documentService.issueDocument(
            {
              organisationId,
              documentType:
                txType === 'withdrawal'
                  ? 'withdrawal_receipt'
                  : txType === 'deposit'
                    ? 'deposit_slip'
                    : 'transaction_receipt',
              entityType: 'transaction',
              entityId: createdTx.id,
              memberId: data.memberId,
              title: `${txType.toUpperCase()} Receipt - ${fund.name}`,
              amount: amountStr,
              currency: fund.currency || 'XAF',
              payload: {
                reference,
                type: txType,
                channel,
                fundName: fund.name,
                amount: amountStr,
              },
              issuedBy: actor?.userId || actor?.sub,
              isDemo: fund.isDemo,
            },
            tx as any,
          );
        } else {
          await tx.insert(schema.approvalRequests).values({
            organisationId,
            requestType: txType === 'withdrawal' ? 'withdrawal' : 'transaction',
            entityId: createdTx.id,
            requestedByUserId: actor?.userId || actor?.sub || null,
            requestedByMemberId: data.memberId,
            amount: amountStr,
            status: 'pending',
            notes: createdTx.description,
            payload: {
              transactionId: createdTx.id,
              accountId: account.id,
              fundId: data.fundId,
              channel,
            },
            isDemo: fund.isDemo,
          });
        }

        await this.activityService.record(
          {
            organisationId,
            actorUserId: actor?.userId || actor?.sub,
            actorMemberId: data.memberId,
            actorName: actor?.name || 'User',
            eventType: `transaction.${txType}`,
            entityType: 'transaction',
            entityId: createdTx.id,
            summary: `${txType} of ${amountStr} ${fund.currency || 'XAF'} (${status})`,
            isDemo: fund.isDemo,
          },
          tx as any,
        );

        await this.notificationService
          .create({
            userId: member.userId,
            organisationId,
            title: 'Transaction Recorded',
            message: `Your ${txType} transaction (${reference}) of ${amountStr} ${fund.currency || 'XAF'} is ${status}.`,
            type: 'transaction',
          })
          .catch(() => undefined);

        return createdTx;
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(error?.message || 'Transaction failed');
    }
  }

  async createMany(
    data: (typeof schema.transactions.$inferInsert)[],
    actor?: any,
  ) {
    const results: any[] = [];
    for (const item of data) {
      const created = await this.create(item as any, actor);
      results.push(created);
    }
    return results;
  }

  async findAll(query: TransactionQueryDto, organisationId?: string, actor?: any) {
    const effectiveQuery: TransactionQueryDto & { organisationId?: string } = {
      ...query,
      organisationId,
      memberId: actor?.role === 'member' ? actor.memberId : query.memberId,
    };
    return this.transactionRepository.findAll(effectiveQuery);
  }

  async findOne(id: string, organisationId?: string, actor?: any) {
    const tx = await this.transactionRepository.findById(id);
    if (!tx) throw new NotFoundException('Transaction not found');
    if (organisationId && tx.organisationId && tx.organisationId !== organisationId) {
      throw new ForbiddenException('Transaction does not belong to this organisation');
    }
    if (actor?.role === 'member' && tx.memberId !== actor.memberId) {
      throw new ForbiddenException('Access denied');
    }
    return tx;
  }

  async reverseTransaction(
    organisationId: string,
    id: string,
    reason: string | undefined,
    actor: any,
  ) {
    return this.db.transaction(async (tx) => {
      const [orig] = await tx
        .select()
        .from(schema.transactions)
        .where(
          and(
            eq(schema.transactions.id, id),
            eq(schema.transactions.organisationId, organisationId),
          ),
        )
        .limit(1);

      if (!orig) throw new NotFoundException('Transaction not found');
      if (orig.status === 'reversed') {
        throw new BadRequestException('Transaction has already been reversed');
      }
      if (orig.status !== 'completed') {
        throw new BadRequestException('Only completed transactions can be reversed');
      }

      const amountMinor = parseMoneyToMinorUnits(orig.amount);
      if (orig.accountId) {
        const [account] = await tx
          .select()
          .from(schema.accounts)
          .where(eq(schema.accounts.id, orig.accountId))
          .limit(1);
        if (account) {
          const curMinor = parseMoneyToMinorUnits(account.balance);
          const wasInflow = [
            'deposit',
            'contribution',
            'refund',
            'interest',
          ].includes(orig.type);
          const nextMinor = wasInflow
            ? Math.max(0, curMinor - amountMinor)
            : curMinor + amountMinor;
          await tx
            .update(schema.accounts)
            .set({ balance: formatMinorUnits(nextMinor), updatedAt: new Date() })
            .where(eq(schema.accounts.id, account.id));
        }
      }

      await tx
        .update(schema.transactions)
        .set({ status: 'reversed', updatedAt: new Date() })
        .where(eq(schema.transactions.id, orig.id));

      const [reversalTx] = await tx
        .insert(schema.transactions)
        .values({
          organisationId,
          reference: generateUniqueReference('REV'),
          memberId: orig.memberId,
          fundId: orig.fundId,
          accountId: orig.accountId,
          sessionId: orig.sessionId,
          loanId: orig.loanId,
          amount: orig.amount,
          currency: orig.currency,
          type: 'reversal',
          channel: orig.channel,
          status: 'completed',
          recordedBy: actor?.userId || actor?.sub || null,
          approvedBy: actor?.userId || actor?.sub || null,
          approvedAt: new Date(),
          reversedTransactionId: orig.id,
          description: `Reversal of ${orig.reference || orig.id}${reason ? `: ${reason}` : ''}`,
          isDemo: orig.isDemo,
        })
        .returning();

      const [linkedJournal] = await tx
        .select()
        .from(schema.journalEntries)
        .where(
          and(
            eq(schema.journalEntries.organisationId, organisationId),
            eq(schema.journalEntries.sourceId, orig.id),
          ),
        )
        .limit(1);

      if (linkedJournal && linkedJournal.status !== 'reversed') {
        await this.accountingService.reverseJournalEntry(
          organisationId,
          linkedJournal.id,
          actor?.userId || actor?.sub,
          reason,
        );
      }

      await this.activityService.record(
        {
          organisationId,
          actorUserId: actor?.userId || actor?.sub,
          actorName: actor?.name || 'Admin',
          eventType: 'transaction.reversed',
          entityType: 'transaction',
          entityId: orig.id,
          summary: `Reversed transaction ${orig.reference || orig.id} (${orig.amount} ${orig.currency})`,
          isDemo: orig.isDemo,
        },
        tx as any,
      );

      return reversalTx;
    });
  }

  async exportCsv(
    query: TransactionQueryDto,
    organisationId: string,
    actor: any,
  ) {
    const rows = (await this.findAll(
      { ...query, page: undefined, limit: undefined },
      organisationId,
      actor,
    )) as any;
    const list = Array.isArray(rows) ? rows : rows?.data || [];
    const header = [
      'Reference',
      'Date',
      'Member',
      'Fund',
      'Type',
      'Channel',
      'Amount',
      'Currency',
      'Status',
      'Description',
    ].join(',');
    const csvRows = list.map((r: any) =>
      [
        r.reference || r.id,
        new Date(r.createdAt).toISOString(),
        `"${(r.memberName || r.memberId || '').replace(/"/g, '""')}"`,
        `"${(r.fundName || r.fundId || '').replace(/"/g, '""')}"`,
        r.type,
        r.channel,
        r.amount,
        r.currency || 'XAF',
        r.status,
        `"${(r.description || '').replace(/"/g, '""')}"`,
      ].join(','),
    );
    return [header, ...csvRows].join('\n');
  }

  async update(id: string, data: any, organisationId?: string) {
    await this.findOne(id, organisationId);
    const { organisationId: _org, amount: _amt, ...safeData } = data;
    return this.transactionRepository.update(id, safeData);
  }

  async remove(id: string, organisationId?: string) {
    await this.findOne(id, organisationId);
    return this.transactionRepository.remove(id);
  }

  async createByReference(
    data: {
      referenceCode: string;
      amount: string;
      channel: string;
      notes?: string;
    },
    actor?: any,
  ) {
    const account = await this.accountRepository.findByAccountNumber(
      data.referenceCode,
    );
    if (!account) {
      throw new BadRequestException('Invalid account number');
    }
    return this.create(
      {
        memberId: account.memberId,
        fundId: account.fundId,
        accountId: account.id,
        amount: data.amount,
        type: 'deposit',
        channel: (data.channel as any) || 'physical_cash',
        notes: data.notes || 'Deposit via Account Number',
      },
      actor,
    );
  }
}
