import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { DisbursementRepository } from './disbursement.repository';
import { AccountRepository } from '../fund/account.repository';
import { MemberRepository } from '../member/member.repository';
import { CreateDisbursementRuleDto } from './dto/disbursement-rule.dto';

@Injectable()
export class DisbursementService {
  constructor(
    private readonly disbursementRepository: DisbursementRepository,
    private readonly accountRepository: AccountRepository,
    private readonly memberRepository: MemberRepository,
  ) {}

  async createRule(data: CreateDisbursementRuleDto) {
    try {
      return await this.disbursementRepository.create(data);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async findAllRules(organisationId: string) {
    try {
      return await this.disbursementRepository.findByOrganisation(
        organisationId,
      );
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async calculate(ruleId: string, memberId?: string) {
    // 1. Fetch Rule
    const rule = await this.disbursementRepository.findById(ruleId);
    if (!rule) {
      throw new InternalServerErrorException('Rule not found');
    }

    // 2. Identify Funds in Expression
    // Regex to find {fund_uuid}
    const fundIdRegex = /\{([0-9a-fA-F-]{36})\}/g;
    const matches = [...rule.expression.matchAll(fundIdRegex)];
    const fundIds = matches.map((match) => match[1]);

    // 3. Fetch Balances for these Funds (for member or all members?)
    // If memberId is provided, we calculate for that member.
    // If not, we might calculate for all? But the request implies assigning beneficiary to session, likely for one member.
    // Let's assume memberId is required for this context.

    if (!memberId) {
      throw new InternalServerErrorException(
        'Member ID required for calculation',
      );
    }

    const member = await this.memberRepository.findById(memberId);
    if (!member) {
      throw new InternalServerErrorException('Member not found');
    }

    const balances: Record<string, number> = {};

    for (const fundId of fundIds) {
      const account = await this.accountRepository.findAccount(
        memberId,
        fundId,
      );
      balances[fundId] = account ? parseFloat(account.balance) : 0;
    }

    // 4. Substitute and Evaluate
    let expression = rule.expression;
    for (const fundId of fundIds) {
      expression = expression.replace(
        `{${fundId}}`,
        balances[fundId].toString(),
      );
    }

    // Safe Eval
    // Validate expression contains only numbers, operators, parens
    if (!/^[\d\.\+\-\*\/\(\)\s]+$/.test(expression)) {
      throw new InternalServerErrorException(
        'Invalid characters in expression after substitution',
      );
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-implied-eval
      const result = new Function(`return ${expression}`)();
      const finalAmount = result * (parseFloat(rule.percentage || '100') / 100);
      return finalAmount;
    } catch (e) {
      throw new InternalServerErrorException('Failed to evaluate formula');
    }
  }
}
