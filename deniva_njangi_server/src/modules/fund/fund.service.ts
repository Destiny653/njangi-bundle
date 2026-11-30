import { Injectable, InternalServerErrorException } from '@nestjs/common';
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
  ) {}

  async create(data: {
    organisationId: string;
    name: string;
    description?: string;
    targetAmount?: string;
    amount: string;
  }) {
    try {
      const fund = await this.fundRepository.create({
        organisationId: data.organisationId,
        name: data.name,
        description: data.description,
        amount: data.amount,
      });

      // 2. Get all members of the organisation
      const members = await this.memberRepository.findByOrganisation(
        data.organisationId,
      );

      // 3. Create accounts for each member
      if (members.length > 0) {
        const accountData = members.map((member) => ({
          memberId: member.id,
          fundId: fund.id,
          balance: '0',
          targetAmount: data.targetAmount || null,
          accountNumber: '',
        }));
        await this.accountRepository.createMany(accountData);

        // Notify members about new fund
        // Notify members about new fund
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
              .catch((err) =>
                console.error('Failed to create notification', err),
              ),
          ),
        );
      }

      return fund;
    } catch (error) {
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
  async findById(id: string) {
    try {
      return await this.fundRepository.findById(id);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async update(id: string, data: any) {
    try {
      return await this.fundRepository.update(id, data);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async remove(id: string) {
    try {
      return await this.fundRepository.remove(id);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async findAccountByNumber(accountNumber: string) {
    try {
      const account =
        await this.accountRepository.findByAccountNumber(accountNumber);
      if (!account) {
        throw new InternalServerErrorException('Account not found'); // Should probably be NotFoundException but user used InternalServer in other places, I'll stick to convention or improve to NotFoundException if imported.
      }
      return account;
    } catch (error) {
      if (error.message === 'Account not found') {
        throw new InternalServerErrorException(error.message); // keeping consistent with existing pattern though it's not ideal
      }
      throw new InternalServerErrorException(error.message);
    }
  }
}
