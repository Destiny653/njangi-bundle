import {
  Controller,
  ForbiddenException,
  Get,
  Inject,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, desc, eq } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId, GetUser } from '../auth/decorators/auth.decorator';

@ApiTags('ACCOUNTS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('accounts')
export class AccountController {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  @Get('member/:memberId')
  @RequirePermissions(PERMISSIONS.SAVINGS_READ)
  @ApiOperation({ summary: 'Get accounts for a member inside current organisation' })
  async findByMember(
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @GetOrgId() orgId: string,
    @GetUser() actor: any,
  ) {
    if (actor.role === 'member' && actor.memberId !== memberId) {
      throw new ForbiddenException('You can only view your own accounts');
    }

    const [member] = await this.db
      .select()
      .from(schema.members)
      .where(
        and(
          eq(schema.members.id, memberId),
          eq(schema.members.organisationId, orgId),
        ),
      )
      .limit(1);

    if (!member) throw new NotFoundException('Member not found in organisation');

    const rows = await this.db
      .select({
        id: schema.accounts.id,
        accountNumber: schema.accounts.accountNumber,
        balance: schema.accounts.balance,
        openingBalance: schema.accounts.openingBalance,
        interestEarned: schema.accounts.interestEarned,
        targetAmount: schema.accounts.targetAmount,
        status: schema.accounts.status,
        memberId: schema.accounts.memberId,
        fundId: schema.accounts.fundId,
        fundName: schema.funds.name,
        fundType: schema.funds.type,
        currency: schema.funds.currency,
        createdAt: schema.accounts.createdAt,
        updatedAt: schema.accounts.updatedAt,
      })
      .from(schema.accounts)
      .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
      .where(
        and(
          eq(schema.accounts.memberId, memberId),
          eq(schema.funds.organisationId, orgId),
        ),
      );

    return {
      data: rows,
      total: rows.length,
      page: 1,
      limit: rows.length || 10,
      totalPages: 1,
    };
  }

  @Get('fund/:fundId')
  @RequirePermissions(PERMISSIONS.FUNDS_READ)
  @ApiOperation({ summary: 'Get all member accounts for a fund inside current organisation' })
  async findByFund(
    @Param('fundId', ParseUUIDPipe) fundId: string,
    @GetOrgId() orgId: string,
  ) {
    const [fund] = await this.db
      .select()
      .from(schema.funds)
      .where(
        and(
          eq(schema.funds.id, fundId),
          eq(schema.funds.organisationId, orgId),
        ),
      )
      .limit(1);

    if (!fund) throw new NotFoundException('Fund not found in organisation');

    const rows = await this.db
      .select({
        id: schema.accounts.id,
        accountNumber: schema.accounts.accountNumber,
        balance: schema.accounts.balance,
        openingBalance: schema.accounts.openingBalance,
        interestEarned: schema.accounts.interestEarned,
        targetAmount: schema.accounts.targetAmount,
        status: schema.accounts.status,
        memberId: schema.accounts.memberId,
        fundId: schema.accounts.fundId,
        fundName: schema.funds.name,
        memberName: schema.users.name,
        memberEmail: schema.users.email,
        createdAt: schema.accounts.createdAt,
        updatedAt: schema.accounts.updatedAt,
      })
      .from(schema.accounts)
      .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
      .innerJoin(schema.members, eq(schema.accounts.memberId, schema.members.id))
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .where(
        and(
          eq(schema.accounts.fundId, fundId),
          eq(schema.funds.organisationId, orgId),
        ),
      );

    return {
      data: rows,
      total: rows.length,
      page: 1,
      limit: rows.length || 10,
      totalPages: 1,
    };
  }

  @Get('fund/:fundId/member/:memberId')
  @RequirePermissions(PERMISSIONS.SAVINGS_READ)
  @ApiOperation({ summary: 'Get specific member account for a fund' })
  async findByFundAndMember(
    @Param('fundId', ParseUUIDPipe) fundId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @GetOrgId() orgId: string,
    @GetUser() actor: any,
  ) {
    if (actor.role === 'member' && actor.memberId !== memberId) {
      throw new ForbiddenException('You can only view your own account');
    }

    const [row] = await this.db
      .select({
        id: schema.accounts.id,
        accountNumber: schema.accounts.accountNumber,
        balance: schema.accounts.balance,
        openingBalance: schema.accounts.openingBalance,
        interestEarned: schema.accounts.interestEarned,
        targetAmount: schema.accounts.targetAmount,
        status: schema.accounts.status,
        memberId: schema.accounts.memberId,
        fundId: schema.accounts.fundId,
        fundName: schema.funds.name,
        currency: schema.funds.currency,
        createdAt: schema.accounts.createdAt,
        updatedAt: schema.accounts.updatedAt,
      })
      .from(schema.accounts)
      .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
      .where(
        and(
          eq(schema.accounts.fundId, fundId),
          eq(schema.accounts.memberId, memberId),
          eq(schema.funds.organisationId, orgId),
        ),
      )
      .limit(1);

    if (!row) throw new NotFoundException('Account not found');
    return row;
  }

  @Get(':id/statement')
  @RequirePermissions(PERMISSIONS.SAVINGS_READ)
  @ApiOperation({ summary: 'Get full account statement and activity history' })
  async getStatement(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
    @GetUser() actor: any,
  ) {
    const [account] = await this.db
      .select({
        id: schema.accounts.id,
        accountNumber: schema.accounts.accountNumber,
        balance: schema.accounts.balance,
        openingBalance: schema.accounts.openingBalance,
        interestEarned: schema.accounts.interestEarned,
        targetAmount: schema.accounts.targetAmount,
        status: schema.accounts.status,
        memberId: schema.accounts.memberId,
        fundId: schema.accounts.fundId,
        fundName: schema.funds.name,
        fundType: schema.funds.type,
        currency: schema.funds.currency,
        memberName: schema.users.name,
        memberCode: schema.members.memberCode,
      })
      .from(schema.accounts)
      .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
      .innerJoin(schema.members, eq(schema.accounts.memberId, schema.members.id))
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .where(
        and(
          eq(schema.accounts.id, id),
          eq(schema.funds.organisationId, orgId),
        ),
      )
      .limit(1);

    if (!account) throw new NotFoundException('Account not found');
    if (actor.role === 'member' && actor.memberId !== account.memberId) {
      throw new ForbiddenException('You can only view your own account statement');
    }

    const txns = await this.db
      .select()
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.accountId, id),
          eq(schema.transactions.organisationId, orgId),
        ),
      )
      .orderBy(desc(schema.transactions.createdAt));

    let totalDeposits = 0;
    let totalWithdrawals = 0;
    let totalFees = 0;
    let pendingAmount = 0;

    for (const t of txns) {
      const amt = Number(t.amount || 0);
      if (t.status === 'pending' || t.status === 'processing') {
        pendingAmount += amt;
        continue;
      }
      if (t.status !== 'completed') continue;
      if (t.type === 'deposit' || t.type === 'contribution') {
        totalDeposits += amt;
      } else if (t.type === 'withdrawal' || t.type === 'payout') {
        totalWithdrawals += amt;
      } else if (t.type === 'fee' || t.type === 'fine' || t.type === 'penalty') {
        totalFees += amt;
      }
    }

    return {
      account,
      summary: {
        openingBalance: Number(account.openingBalance),
        totalDeposits,
        totalWithdrawals,
        interestEarned: Number(account.interestEarned),
        fees: totalFees,
        currentBalance: Number(account.balance),
        availableBalance:
          account.status === 'frozen' || account.status === 'closed'
            ? 0
            : Number(account.balance),
        pendingTransactionsAmount: pendingAmount,
      },
      transactions: txns,
    };
  }

  @Patch(':id/freeze')
  @RequirePermissions(PERMISSIONS.SAVINGS_MANAGE)
  @ApiOperation({ summary: 'Freeze a member savings account' })
  async freeze(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.setStatus(id, orgId, 'frozen');
  }

  @Patch(':id/unfreeze')
  @RequirePermissions(PERMISSIONS.SAVINGS_MANAGE)
  @ApiOperation({ summary: 'Unfreeze a member savings account' })
  async unfreeze(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.setStatus(id, orgId, 'active');
  }

  @Patch(':id/close')
  @RequirePermissions(PERMISSIONS.SAVINGS_MANAGE)
  @ApiOperation({ summary: 'Close a member savings account' })
  async close(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.setStatus(id, orgId, 'closed');
  }

  private async setStatus(id: string, orgId: string, status: string) {
    const [existing] = await this.db
      .select({ id: schema.accounts.id })
      .from(schema.accounts)
      .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
      .where(
        and(
          eq(schema.accounts.id, id),
          eq(schema.funds.organisationId, orgId),
        ),
      )
      .limit(1);

    if (!existing) throw new NotFoundException('Account not found');

    const [updated] = await this.db
      .update(schema.accounts)
      .set({ status, updatedAt: new Date() })
      .where(eq(schema.accounts.id, id))
      .returning();

    return updated;
  }
}
