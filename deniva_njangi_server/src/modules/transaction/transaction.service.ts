import {
  Injectable,
  InternalServerErrorException,
  HttpException,
  Inject,
  forwardRef,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { TransactionQueryDto } from './dto/transaction-query.dto';
import { TransactionRepository } from './transaction.repository';
import { FundService } from '../fund/fund.service';
import { MemberRepository } from '../member/member.repository';
import { NotificationService } from '../notification/notification.service';
import { AccountRepository } from '../fund/account.repository';
import { SessionRepository } from '../session/session.repository';
import * as schema from '../../core/db/schemas';

@Injectable()
export class TransactionService {
  constructor(
    private readonly transactionRepository: TransactionRepository,
    private readonly fundService: FundService,
    private readonly memberRepository: MemberRepository,
    private readonly notificationService: NotificationService,
    private readonly accountRepository: AccountRepository,
    @Inject(forwardRef(() => SessionRepository))
    private readonly sessionRepository: SessionRepository,
  ) {}

  async create(data: CreateTransactionDto) {
    try {
      if (data.type === 'deposit' && data.fundId) {
        const fund = await this.fundService.findById(data.fundId);
        if (!fund) throw new NotFoundException('Fund not found');

        if (parseFloat(data.amount) !== parseFloat(fund.amount))
          throw new BadRequestException(
            `Deposit amount must match fund amount (${fund.amount})`,
          );
      }

      const transactionData = {
        ...data,
      } as typeof schema.transactions.$inferInsert;

      if (transactionData.channel === 'physical_cash') {
        transactionData.status = 'completed';
      } else {
        transactionData.status = 'pending';
        // Logic for Mobile Money Debit
        const member = await this.memberRepository.findById(data.memberId);
        if (member) {
          console.log(
            `[MOCK MOMO] Debiting ${data.amount} from member ${member.id} via ${data.channel}`,
          );
        }
      }

      const transaction =
        await this.transactionRepository.create(transactionData);

      if (transactionData.status === 'completed') {
        const account = await this.accountRepository.findAccount(
          data.memberId,
          data.fundId,
        );

        if (account) {
          const currentBalance = parseFloat(account.balance);
          const amount = parseFloat(data.amount);
          let newBalance = currentBalance;

          if (data.type === 'deposit') {
            newBalance += amount;
          } else if (data.type === 'withdrawal') {
            newBalance -= amount;
          }

          await this.accountRepository.update(account.id, {
            balance: newBalance.toFixed(2),
          });
        }
      }

      const member = await this.memberRepository.findById(data.memberId);
      if (member) {
        this.notificationService
          .create({
            userId: member.userId,
            organisationId: member.organisationId,
            title: 'Transaction Created',
            message: `Your transaction of ${data.amount} for ${data.type} is ${transactionData.status}`,
            type: 'transaction',
          })
          .catch((err) => console.error('Failed to create notification', err));
      }

      return transaction;
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async createMany(data: (typeof schema.transactions.$inferInsert)[]) {
    try {
      return await this.transactionRepository.createMany(data);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
    }
  }

  async findAll(query: TransactionQueryDto) {
    try {
      return await this.transactionRepository.findAll(query);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async findOne(id: string) {
    try {
      return await this.transactionRepository.findById(id);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async update(id: string, data: any) {
    try {
      return await this.transactionRepository.update(id, data);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async remove(id: string) {
    try {
      return await this.transactionRepository.remove(id);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async createByReference(data: {
    referenceCode: string; // Account Number or Session Code
    amount: string;
    channel: string;
    notes?: string;
  }) {
    try {
      let account: any = null;
      let session: any = null;

      // 1. Check if reference matches Account Number
      account = await this.accountRepository.findByAccountNumber(
        data.referenceCode,
      );

      if (account) {
        // Direct Assignment
      } else {
        session = await this.sessionRepository.findByCode(data.referenceCode);
        if (session) {
          throw new BadRequestException(
            'Session deposit requires authenticated member context or implementation pending',
          );
        }
        throw new BadRequestException('Invalid account number or session code');
      }

      if (!account) throw new BadRequestException('Account not found');

      const transactionPayload = {
        memberId: account.memberId,
        fundId: account.fundId,
        amount: data.amount,
        type: 'deposit',
        channel: data.channel as any,
        status: 'completed',
        notes: data.notes || 'Deposit via Account Number',
      };

      return await this.create({
        ...transactionPayload,
        type: 'deposit',
        channel: 'physical_cash',
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(error.message);
    }
  }
}
