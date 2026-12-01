import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { DisbursementRepository } from './disbursement.repository';
import { AccountRepository } from '../fund/account.repository';
import { MemberRepository } from '../member/member.repository';
import { CreateDisbursementRuleDto } from './dto/disbursement-rule.dto';

/**
 * Safe recursive-descent arithmetic parser for +, -, *, /, parentheses, and numeric literals.
 * Avoids any use of eval or new Function.
 */
function evaluateSafeArithmetic(expr: string): number {
  const tokens = expr.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
  if (!tokens || tokens.join('') !== expr.replace(/\s+/g, '')) {
    throw new BadRequestException('Invalid arithmetic expression');
  }

  let pos = 0;

  function parseExpression(): number {
    let val = parseTerm();
    while (pos < tokens!.length && (tokens![pos] === '+' || tokens![pos] === '-')) {
      const op = tokens![pos++];
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (pos < tokens!.length && (tokens![pos] === '*' || tokens![pos] === '/')) {
      const op = tokens![pos++];
      const right = parseFactor();
      if (op === '/') {
        if (right === 0) throw new BadRequestException('Division by zero in disbursement formula');
        val = val / right;
      } else {
        val = val * right;
      }
    }
    return val;
  }

  function parseFactor(): number {
    if (tokens![pos] === '(') {
      pos++;
      const val = parseExpression();
      if (tokens![pos] !== ')') {
        throw new BadRequestException('Mismatched parentheses in disbursement formula');
      }
      pos++;
      return val;
    }
    if (tokens![pos] === '-') {
      pos++;
      return -parseFactor();
    }
    const num = Number(tokens![pos++]);
    if (Number.isNaN(num)) {
      throw new BadRequestException('Invalid number in disbursement formula');
    }
    return num;
  }

  const result = parseExpression();
  if (pos !== tokens.length) {
    throw new BadRequestException('Unexpected trailing tokens in disbursement formula');
  }
  return result;
}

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

  async calculate(ruleId: string, memberId?: string, organisationId?: string) {
    try {
      const rule = await this.disbursementRepository.findById(ruleId);
      if (!rule) {
        throw new NotFoundException('Rule not found');
      }
      if (organisationId && rule.organisationId !== organisationId) {
        throw new ForbiddenException('Disbursement rule does not belong to this organisation');
      }

      if (!memberId) {
        throw new BadRequestException('Member ID required for calculation');
      }

      const member = await this.memberRepository.findById(memberId);
      if (!member || member.organisationId !== rule.organisationId) {
        throw new NotFoundException('Member not found in organisation');
      }

      const fundIdRegex = /\{([0-9a-fA-F-]{36})\}/g;
      const matches = [...rule.expression.matchAll(fundIdRegex)];
      const fundIds = matches.map((match) => match[1]);

      const balances: Record<string, number> = {};
      for (const fundId of fundIds) {
        const account = await this.accountRepository.findAccount(
          memberId,
          fundId,
        );
        balances[fundId] = account ? Number(account.balance) : 0;
      }

      let expression = rule.expression;
      for (const fundId of fundIds) {
        expression = expression.replaceAll(
          `{${fundId}}`,
          balances[fundId].toString(),
        );
      }

      const result = evaluateSafeArithmetic(expression);
      const finalAmount =
        result * (Number(rule.percentage || '100') / 100);
      return Math.round(finalAmount * 100) / 100;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Failed to evaluate formula');
    }
  }
}
