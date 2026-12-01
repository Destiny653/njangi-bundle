import {
  Injectable,
  Inject,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, count, desc, eq, inArray } from 'drizzle-orm';
import * as bcrypt from 'bcryptjs';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';

@Injectable()
export class UserService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async getMe(userId: string) {
    const [user] = await this.db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        code: schema.users.code,
        email: schema.users.email,
        phone: schema.users.phone,
        platformRole: schema.users.platformRole,
        status: schema.users.status,
        isDemo: schema.users.isDemo,
        isVerified: schema.users.isVerified,
        avatarUrl: schema.users.avatarUrl,
        lastLoginAt: schema.users.lastLoginAt,
        createdAt: schema.users.createdAt,
        updatedAt: schema.users.updatedAt,
      })
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateMe(
    userId: string,
    payload: { name?: string; phone?: string; avatarUrl?: string },
  ) {
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (payload.name?.trim()) updates.name = payload.name.trim();
    if (payload.phone?.trim()) updates.phone = payload.phone.trim();
    if (payload.avatarUrl !== undefined) updates.avatarUrl = payload.avatarUrl;

    const [updated] = await this.db
      .update(schema.users)
      .set(updates)
      .where(eq(schema.users.id, userId))
      .returning({
        id: schema.users.id,
        name: schema.users.name,
        code: schema.users.code,
        email: schema.users.email,
        phone: schema.users.phone,
        isDemo: schema.users.isDemo,
        avatarUrl: schema.users.avatarUrl,
        updatedAt: schema.users.updatedAt,
      });

    if (!updated) throw new NotFoundException('User not found');
    return updated;
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    if (!newPassword || newPassword.length < 6) {
      throw new BadRequestException('New password must be at least 6 characters');
    }

    const [user] = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    if (!user || !user.password) {
      throw new UnauthorizedException('Unable to verify current credentials');
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.db
      .update(schema.users)
      .set({ password: hashedPassword, updatedAt: new Date() })
      .where(eq(schema.users.id, userId));

    return { message: 'Password changed successfully' };
  }

  async getMyOrganisations(userId: string) {
    return this.db
      .select({
        id: schema.organisations.id,
        name: schema.organisations.name,
        slug: schema.organisations.slug,
        description: schema.organisations.description,
        category: schema.organisations.category,
        accessStatus: schema.organisations.accessStatus,
        isDemo: schema.organisations.isDemo,
        memberId: schema.members.id,
        memberCode: schema.members.memberCode,
        role: schema.members.role,
        alias: schema.members.alias,
        status: schema.members.status,
      })
      .from(schema.members)
      .innerJoin(
        schema.organisations,
        eq(schema.members.organisationId, schema.organisations.id),
      )
      .where(
        and(
          eq(schema.members.userId, userId),
          eq(schema.members.status, 'active'),
        ),
      );
  }

  async getMyAccounts(userId: string, organisationId?: string) {
    const memberFilters = [eq(schema.members.userId, userId)];
    if (organisationId) {
      memberFilters.push(eq(schema.members.organisationId, organisationId));
    }

    const memberRows = await this.db
      .select({ id: schema.members.id })
      .from(schema.members)
      .where(and(...memberFilters));

    const memberIds = memberRows.map((m) => m.id);
    if (memberIds.length === 0) return [];

    return this.db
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
        organisationId: schema.funds.organisationId,
        fundName: schema.funds.name,
        fundType: schema.funds.type,
        currency: schema.funds.currency,
        createdAt: schema.accounts.createdAt,
        updatedAt: schema.accounts.updatedAt,
      })
      .from(schema.accounts)
      .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
      .where(inArray(schema.accounts.memberId, memberIds));
  }

  async getMyTransactions(
    userId: string,
    organisationId?: string,
    page = 1,
    limit = 20,
  ) {
    const safeLimit = Math.min(limit, 100);
    const offset = (page - 1) * safeLimit;
    const memberFilters = [eq(schema.members.userId, userId)];
    if (organisationId) {
      memberFilters.push(eq(schema.members.organisationId, organisationId));
    }

    const memberRows = await this.db
      .select({ id: schema.members.id })
      .from(schema.members)
      .where(and(...memberFilters));

    const memberIds = memberRows.map((m) => m.id);
    if (memberIds.length === 0) {
      return {
        data: [],
        total: 0,
        page,
        limit: safeLimit,
        totalPages: 0,
      };
    }

    const [rows, totalRows] = await Promise.all([
      this.db
        .select({
          id: schema.transactions.id,
          reference: schema.transactions.reference,
          organisationId: schema.transactions.organisationId,
          memberId: schema.transactions.memberId,
          fundId: schema.transactions.fundId,
          fundName: schema.funds.name,
          accountId: schema.transactions.accountId,
          sessionId: schema.transactions.sessionId,
          loanId: schema.transactions.loanId,
          amount: schema.transactions.amount,
          currency: schema.transactions.currency,
          type: schema.transactions.type,
          channel: schema.transactions.channel,
          status: schema.transactions.status,
          description: schema.transactions.description,
          createdAt: schema.transactions.createdAt,
          updatedAt: schema.transactions.updatedAt,
        })
        .from(schema.transactions)
        .leftJoin(schema.funds, eq(schema.transactions.fundId, schema.funds.id))
        .where(inArray(schema.transactions.memberId, memberIds))
        .orderBy(desc(schema.transactions.createdAt))
        .limit(safeLimit)
        .offset(offset),
      this.db
        .select({ total: count() })
        .from(schema.transactions)
        .where(inArray(schema.transactions.memberId, memberIds)),
    ]);

    const total = Number(totalRows[0]?.total ?? 0);
    return {
      data: rows,
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  async getMyNotifications(userId: string, page = 1, limit = 20) {
    const safeLimit = Math.min(limit, 100);
    const offset = (page - 1) * safeLimit;

    const [rows, totalRows] = await Promise.all([
      this.db
        .select()
        .from(schema.notifications)
        .where(eq(schema.notifications.userId, userId))
        .orderBy(desc(schema.notifications.createdAt))
        .limit(safeLimit)
        .offset(offset),
      this.db
        .select({ total: count() })
        .from(schema.notifications)
        .where(eq(schema.notifications.userId, userId)),
    ]);

    const total = Number(totalRows[0]?.total ?? 0);
    return {
      data: rows,
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  async markNotificationRead(userId: string, id: number) {
    const [updated] = await this.db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(schema.notifications.id, id),
          eq(schema.notifications.userId, userId),
        ),
      )
      .returning();

    if (!updated) throw new NotFoundException('Notification not found');
    return updated;
  }
}
