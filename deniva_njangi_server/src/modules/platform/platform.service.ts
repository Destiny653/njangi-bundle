import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  or,
  sql,
  SQL,
} from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import {
  GrantPlatformAdminDto,
  PlatformOrganisationQueryDto,
  UpdateOrganisationAccessDto,
} from './dto/platform.dto';
import { generateUniqueReference } from '../../common/finance/money.util';

type PlatformActor = {
  id: string;
  name: string;
  email: string | null;
  platformRole: string;
};

@Injectable()
export class PlatformService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async getMe(actor: PlatformActor) {
    return actor;
  }

  async overview() {
    const since = new Date();
    since.setDate(since.getDate() - 30);

    const [
      organisationRows,
      memberRows,
      fundRows,
      transactionRows,
      volumeRows,
      recentOrganisations,
      recentActivity,
      subscriptionRows,
      openTicketRows,
    ] = await Promise.all([
      this.db
        .select({
          accessStatus: schema.organisations.accessStatus,
          total: count(),
        })
        .from(schema.organisations)
        .groupBy(schema.organisations.accessStatus),
      this.db.select({ total: count() }).from(schema.members),
      this.db.select({ total: count() }).from(schema.funds),
      this.db
        .select({ total: count() })
        .from(schema.transactions)
        .where(gte(schema.transactions.createdAt, since)),
      this.db
        .select({
          volume: sql<string>`coalesce(sum(${schema.transactions.amount}), 0)`,
        })
        .from(schema.transactions)
        .where(
          and(
            eq(schema.transactions.status, 'completed'),
            gte(schema.transactions.createdAt, since),
          ),
        ),
      this.db
        .select({
          id: schema.organisations.id,
          name: schema.organisations.name,
          slug: schema.organisations.slug,
          planCode: schema.organisations.planCode,
          accessStatus: schema.organisations.accessStatus,
          isDemo: schema.organisations.isDemo,
          createdAt: schema.organisations.createdAt,
        })
        .from(schema.organisations)
        .orderBy(desc(schema.organisations.createdAt))
        .limit(8),
      this.listActivity(1, 8),
      this.db
        .select({
          status: schema.organisationSubscriptions.status,
          amount: schema.organisationSubscriptions.amount,
        })
        .from(schema.organisationSubscriptions),
      this.db
        .select({ total: count() })
        .from(schema.supportTickets)
        .where(
          or(
            eq(schema.supportTickets.status, 'open'),
            eq(schema.supportTickets.status, 'in_progress'),
          ),
        ),
    ]);

    const access: Record<string, number> = {
      active: 0,
      restricted: 0,
      suspended: 0,
      pending: 0,
      archived: 0,
    };
    for (const row of organisationRows) {
      access[row.accessStatus] = Number(row.total);
    }

    const activeSubscriptions = subscriptionRows.filter(
      (s) => s.status === 'active' || s.status === 'trial',
    );
    const monthlyRecurringRevenue = activeSubscriptions.reduce(
      (sum, s) => sum + Number(s.amount || 0),
      0,
    );

    return {
      organisations: {
        total: Object.values(access).reduce((a, b) => a + b, 0),
        active: access.active,
        restricted: access.restricted,
        suspended: access.suspended,
        pending: access.pending,
        archived: access.archived,
      },
      members: Number(memberRows[0]?.total ?? 0),
      funds: Number(fundRows[0]?.total ?? 0),
      transactionsLast30Days: Number(transactionRows[0]?.total ?? 0),
      completedVolumeLast30Days: volumeRows[0]?.volume ?? '0',
      subscriptions: {
        total: subscriptionRows.length,
        active: activeSubscriptions.length,
        mrr: monthlyRecurringRevenue,
      },
      openSupportTickets: Number(openTicketRows[0]?.total ?? 0),
      recentOrganisations,
      recentActivity: recentActivity.items,
    };
  }

  async listOrganisations(query: PlatformOrganisationQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const offset = (page - 1) * limit;
    const filters: SQL[] = [];

    if (query.accessStatus) {
      filters.push(eq(schema.organisations.accessStatus, query.accessStatus));
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      const searchFilter = or(
        ilike(schema.organisations.name, term),
        ilike(schema.organisations.slug, term),
      );
      if (searchFilter) {
        filters.push(searchFilter);
      }
    }

    const where = filters.length ? and(...filters) : undefined;

    const memberCounts = this.db
      .select({
        organisationId: schema.members.organisationId,
        total: count().as('member_total'),
      })
      .from(schema.members)
      .groupBy(schema.members.organisationId)
      .as('member_counts');

    const [rows, totalRows] = await Promise.all([
      this.db
        .select({
          id: schema.organisations.id,
          name: schema.organisations.name,
          slug: schema.organisations.slug,
          category: schema.organisations.category,
          planCode: schema.organisations.planCode,
          isDemo: schema.organisations.isDemo,
          description: schema.organisations.description,
          accessStatus: schema.organisations.accessStatus,
          accessReason: schema.organisations.accessReason,
          accessUpdatedAt: schema.organisations.accessUpdatedAt,
          meetingDay: schema.organisations.meetingDay,
          meetingFrequency: schema.organisations.meetingFrequency,
          createdAt: schema.organisations.createdAt,
          founderName: schema.users.name,
          founderEmail: schema.users.email,
          memberCount: sql<number>`coalesce(${memberCounts.total}, 0)`,
        })
        .from(schema.organisations)
        .leftJoin(
          schema.users,
          eq(schema.organisations.createdBy, schema.users.id),
        )
        .leftJoin(
          memberCounts,
          eq(memberCounts.organisationId, schema.organisations.id),
        )
        .where(where)
        .orderBy(desc(schema.organisations.createdAt))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ total: count() })
        .from(schema.organisations)
        .where(where),
    ]);

    const total = Number(totalRows[0]?.total ?? 0);
    return {
      items: rows.map((row) => ({
        ...row,
        memberCount: Number(row.memberCount),
      })),
      ...this.pageMeta(page, limit, total),
    };
  }

  async getOrganisation(id: string) {
    const [organisation] = await this.db
      .select({
        id: schema.organisations.id,
        name: schema.organisations.name,
        slug: schema.organisations.slug,
        category: schema.organisations.category,
        planCode: schema.organisations.planCode,
        isDemo: schema.organisations.isDemo,
        description: schema.organisations.description,
        accessStatus: schema.organisations.accessStatus,
        accessReason: schema.organisations.accessReason,
        accessUpdatedAt: schema.organisations.accessUpdatedAt,
        meetingDay: schema.organisations.meetingDay,
        meetingFrequency: schema.organisations.meetingFrequency,
        settings: schema.organisations.settings,
        createdAt: schema.organisations.createdAt,
        updatedAt: schema.organisations.updatedAt,
        founderName: schema.users.name,
        founderEmail: schema.users.email,
        founderPhone: schema.users.phone,
      })
      .from(schema.organisations)
      .leftJoin(schema.users, eq(schema.organisations.createdBy, schema.users.id))
      .where(eq(schema.organisations.id, id))
      .limit(1);

    if (!organisation) {
      throw new NotFoundException('Organisation not found');
    }

    const [
      members,
      funds,
      sessions,
      transactions,
      volume,
      recentTransactions,
      subscription,
    ] = await Promise.all([
      this.db
        .select({ total: count() })
        .from(schema.members)
        .where(eq(schema.members.organisationId, id)),
      this.db
        .select({ total: count() })
        .from(schema.funds)
        .where(eq(schema.funds.organisationId, id)),
      this.db
        .select({ total: count() })
        .from(schema.sessions)
        .where(eq(schema.sessions.organisationId, id)),
      this.db
        .select({ total: count() })
        .from(schema.transactions)
        .where(eq(schema.transactions.organisationId, id)),
      this.db
        .select({
          volume: sql<string>`coalesce(sum(${schema.transactions.amount}), 0)`,
        })
        .from(schema.transactions)
        .where(
          and(
            eq(schema.transactions.organisationId, id),
            eq(schema.transactions.status, 'completed'),
          ),
        ),
      this.db
        .select({
          id: schema.transactions.id,
          reference: schema.transactions.reference,
          amount: schema.transactions.amount,
          type: schema.transactions.type,
          status: schema.transactions.status,
          createdAt: schema.transactions.createdAt,
        })
        .from(schema.transactions)
        .where(eq(schema.transactions.organisationId, id))
        .orderBy(desc(schema.transactions.createdAt))
        .limit(10),
      this.db
        .select()
        .from(schema.organisationSubscriptions)
        .where(eq(schema.organisationSubscriptions.organisationId, id))
        .limit(1),
    ]);

    const activity = await this.listActivity(1, 10, id);

    return {
      organisation,
      subscription: subscription[0] || null,
      metrics: {
        members: Number(members[0]?.total ?? 0),
        funds: Number(funds[0]?.total ?? 0),
        sessions: Number(sessions[0]?.total ?? 0),
        transactions: Number(transactions[0]?.total ?? 0),
        completedVolume: volume[0]?.volume ?? '0',
      },
      recentTransactions,
      activity: activity.items,
    };
  }

  async updateAccess(
    id: string,
    actor: PlatformActor,
    dto: UpdateOrganisationAccessDto,
  ) {
    const reason = dto.reason?.trim() || null;
    if (dto.accessStatus !== 'active' && !reason) {
      throw new BadRequestException(
        'A reason is required to restrict or suspend an organisation',
      );
    }

    const [existing] = await this.db
      .select({ id: schema.organisations.id, name: schema.organisations.name })
      .from(schema.organisations)
      .where(eq(schema.organisations.id, id))
      .limit(1);

    if (!existing) {
      throw new NotFoundException('Organisation not found');
    }

    const [updated] = await this.db
      .update(schema.organisations)
      .set({
        accessStatus: dto.accessStatus as any,
        accessReason: dto.accessStatus === 'active' ? null : reason,
        accessUpdatedAt: new Date(),
        accessUpdatedBy: actor.id,
        updatedAt: new Date(),
      })
      .where(eq(schema.organisations.id, id))
      .returning();

    await this.record(actor.id, id, 'organisation.access_updated', {
      name: existing.name,
      accessStatus: dto.accessStatus,
      reason,
    });

    return updated;
  }

  async listPlans() {
    return this.db
      .select()
      .from(schema.subscriptionPlans)
      .orderBy(schema.subscriptionPlans.monthlyPrice);
  }

  async upsertPlan(actor: PlatformActor, dto: any) {
    const [existing] = await this.db
      .select()
      .from(schema.subscriptionPlans)
      .where(eq(schema.subscriptionPlans.code, dto.code))
      .limit(1);

    if (existing) {
      const [updated] = await this.db
        .update(schema.subscriptionPlans)
        .set({
          name: dto.name ?? existing.name,
          description: dto.description ?? existing.description,
          monthlyPrice:
            dto.monthlyPrice !== undefined
              ? String(dto.monthlyPrice)
              : existing.monthlyPrice,
          annualPrice:
            dto.annualPrice !== undefined
              ? String(dto.annualPrice)
              : existing.annualPrice,
          maxMembers: dto.maxMembers ?? existing.maxMembers,
          maxFunds: dto.maxFunds ?? existing.maxFunds,
          features: dto.features ?? existing.features,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
        })
        .where(eq(schema.subscriptionPlans.id, existing.id))
        .returning();
      return updated;
    }

    const [created] = await this.db
      .insert(schema.subscriptionPlans)
      .values({
        code: dto.code,
        name: dto.name,
        description: dto.description || null,
        monthlyPrice: String(dto.monthlyPrice ?? 0),
        annualPrice: String(dto.annualPrice ?? 0),
        currency: dto.currency || 'XAF',
        maxMembers: dto.maxMembers ?? null,
        maxAdmins: dto.maxAdmins ?? null,
        maxFunds: dto.maxFunds ?? null,
        features: dto.features || [],
        isActive: dto.isActive ?? true,
      })
      .returning();

    await this.record(actor.id, null, 'platform.plan_created', {
      code: created.code,
    });
    return created;
  }

  async listSubscriptions() {
    return this.db
      .select({
        subscription: schema.organisationSubscriptions,
        organisationName: schema.organisations.name,
        organisationSlug: schema.organisations.slug,
        planCode: schema.subscriptionPlans.code,
        planName: schema.subscriptionPlans.name,
      })
      .from(schema.organisationSubscriptions)
      .innerJoin(
        schema.organisations,
        eq(
          schema.organisationSubscriptions.organisationId,
          schema.organisations.id,
        ),
      )
      .innerJoin(
        schema.subscriptionPlans,
        eq(schema.organisationSubscriptions.planId, schema.subscriptionPlans.id),
      )
      .orderBy(desc(schema.organisationSubscriptions.updatedAt));
  }

  async assignSubscription(
    organisationId: string,
    actor: PlatformActor,
    dto: { planCode: string; billingCycle?: string; status?: string },
  ) {
    const [plan] = await this.db
      .select()
      .from(schema.subscriptionPlans)
      .where(eq(schema.subscriptionPlans.code, dto.planCode))
      .limit(1);
    if (!plan) throw new NotFoundException('Subscription plan not found');

    const billingCycle = dto.billingCycle || 'monthly';
    const amount =
      billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
    const periodEnd = new Date();
    periodEnd.setDate(
      periodEnd.getDate() + (billingCycle === 'annual' ? 365 : 30),
    );

    const [existing] = await this.db
      .select()
      .from(schema.organisationSubscriptions)
      .where(eq(schema.organisationSubscriptions.organisationId, organisationId))
      .limit(1);

    await this.db
      .update(schema.organisations)
      .set({ planCode: plan.code, updatedAt: new Date() })
      .where(eq(schema.organisations.id, organisationId));

    let sub;
    if (existing) {
      const [updated] = await this.db
        .update(schema.organisationSubscriptions)
        .set({
          planId: plan.id,
          billingCycle,
          amount,
          status: dto.status || 'active',
          currentPeriodStart: new Date(),
          currentPeriodEnd: periodEnd,
          updatedAt: new Date(),
        })
        .where(eq(schema.organisationSubscriptions.id, existing.id))
        .returning();
      sub = updated;
    } else {
      const [created] = await this.db
        .insert(schema.organisationSubscriptions)
        .values({
          organisationId,
          planId: plan.id,
          billingCycle,
          amount,
          currency: plan.currency,
          status: dto.status || 'active',
          currentPeriodStart: new Date(),
          currentPeriodEnd: periodEnd,
          lastInvoiceNumber: generateUniqueReference('INV'),
        })
        .returning();
      sub = created;
    }

    await this.record(actor.id, organisationId, 'subscription.updated', {
      planCode: plan.code,
      billingCycle,
    });

    return sub;
  }

  async listPlatformUsers(search?: string) {
    const where = search?.trim()
      ? or(
          ilike(schema.users.name, `%${search.trim()}%`),
          ilike(schema.users.email, `%${search.trim()}%`),
        )
      : undefined;

    return this.db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        phone: schema.users.phone,
        platformRole: schema.users.platformRole,
        status: schema.users.status,
        isDemo: schema.users.isDemo,
        lastLoginAt: schema.users.lastLoginAt,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(where)
      .orderBy(desc(schema.users.createdAt))
      .limit(100);
  }

  async updateUserStatus(
    userId: string,
    actor: PlatformActor,
    dto: { status?: string; platformRole?: string },
  ) {
    if (actor.id === userId && dto.status === 'suspended') {
      throw new BadRequestException('You cannot suspend your own account');
    }
    const [updated] = await this.db
      .update(schema.users)
      .set({
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.platformRole ? { platformRole: dto.platformRole as any } : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.users.id, userId))
      .returning({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        platformRole: schema.users.platformRole,
        status: schema.users.status,
      });

    if (!updated) throw new NotFoundException('User not found');
    await this.record(actor.id, null, 'platform.user_updated', {
      userId,
      ...dto,
    });
    return updated;
  }

  async listTransactionsSummary() {
    const [recent, subs] = await Promise.all([
      this.db
        .select({
          id: schema.transactions.id,
          reference: schema.transactions.reference,
          organisationId: schema.transactions.organisationId,
          organisationName: schema.organisations.name,
          amount: schema.transactions.amount,
          currency: schema.transactions.currency,
          type: schema.transactions.type,
          channel: schema.transactions.channel,
          status: schema.transactions.status,
          createdAt: schema.transactions.createdAt,
        })
        .from(schema.transactions)
        .leftJoin(
          schema.organisations,
          eq(schema.transactions.organisationId, schema.organisations.id),
        )
        .orderBy(desc(schema.transactions.createdAt))
        .limit(50),
      this.listSubscriptions(),
    ]);

    return {
      recentTransactions: recent,
      subscriptionInvoices: subs,
    };
  }

  async getMonitoringHealth() {
    const [jobRuns, orgCount, activeTxCount, failedNotifications] =
      await Promise.all([
        this.db
          .select()
          .from(schema.backgroundJobRuns)
          .orderBy(desc(schema.backgroundJobRuns.startedAt))
          .limit(20),
        this.db.select({ total: count() }).from(schema.organisations),
        this.db.select({ total: count() }).from(schema.transactions),
        this.db
          .select({ total: count() })
          .from(schema.notifications)
          .where(eq(schema.notifications.deliveryStatus, 'failed')),
      ]);

    return {
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
      totals: {
        organisations: Number(orgCount[0]?.total ?? 0),
        transactions: Number(activeTxCount[0]?.total ?? 0),
        failedNotifications: Number(failedNotifications[0]?.total ?? 0),
      },
      recentJobs: jobRuns,
    };
  }

  async listSupportTickets() {
    return this.db
      .select({
        ticket: schema.supportTickets,
        organisationName: schema.organisations.name,
        submitterName: schema.users.name,
      })
      .from(schema.supportTickets)
      .leftJoin(
        schema.organisations,
        eq(schema.supportTickets.organisationId, schema.organisations.id),
      )
      .leftJoin(
        schema.users,
        eq(schema.supportTickets.submittedByUserId, schema.users.id),
      )
      .orderBy(desc(schema.supportTickets.createdAt));
  }

  async updateSupportTicket(
    id: string,
    actor: PlatformActor,
    dto: { status?: string; resolutionNotes?: string; priority?: string },
  ) {
    const [updated] = await this.db
      .update(schema.supportTickets)
      .set({
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.priority ? { priority: dto.priority } : {}),
        ...(dto.resolutionNotes !== undefined
          ? { resolutionNotes: dto.resolutionNotes }
          : {}),
        ...(dto.status === 'resolved' || dto.status === 'closed'
          ? { resolvedAt: new Date() }
          : {}),
        assignedToUserId: actor.id,
        updatedAt: new Date(),
      })
      .where(eq(schema.supportTickets.id, id))
      .returning();

    if (!updated) throw new NotFoundException('Support ticket not found');
    await this.record(actor.id, updated.organisationId, 'support.ticket_updated', {
      ticketNumber: updated.ticketNumber,
      status: updated.status,
    });
    return updated;
  }

  async broadcastNotification(
    actor: PlatformActor,
    dto: { title: string; message: string; organisationId?: string },
  ) {
    const targets = dto.organisationId
      ? await this.db
          .select({ userId: schema.members.userId, orgId: schema.members.organisationId })
          .from(schema.members)
          .where(eq(schema.members.organisationId, dto.organisationId))
      : await this.db
          .select({ userId: schema.users.id })
          .from(schema.users)
          .limit(200);

    const uniqueUserIds = Array.from(
      new Set(targets.map((t) => t.userId).filter(Boolean)),
    );

    if (uniqueUserIds.length > 0) {
      await this.db.insert(schema.notifications).values(
        uniqueUserIds.map((userId) => ({
          userId,
          organisationId: dto.organisationId || null,
          title: dto.title,
          message: dto.message,
          type: 'system' as const,
          priority: 'high',
        })),
      );
    }

    await this.record(
      actor.id,
      dto.organisationId || null,
      'platform.broadcast_sent',
      { recipients: uniqueUserIds.length, title: dto.title },
    );

    return { sentCount: uniqueUserIds.length };
  }

  async getPlatformSettings() {
    const rows = await this.db.select().from(schema.platformSettings);
    const map: Record<string, unknown> = {};
    for (const r of rows) {
      map[r.key] = r.value;
    }
    return {
      demoModeEnabled: process.env.DEMO_MODE === 'true',
      defaultCurrency: 'XAF',
      defaultTrialDays: 14,
      settings: map,
    };
  }

  async updatePlatformSetting(
    actor: PlatformActor,
    key: string,
    value: Record<string, unknown>,
  ) {
    const [existing] = await this.db
      .select()
      .from(schema.platformSettings)
      .where(eq(schema.platformSettings.key, key))
      .limit(1);

    let saved;
    if (existing) {
      const [updated] = await this.db
        .update(schema.platformSettings)
        .set({ value, updatedBy: actor.id, updatedAt: new Date() })
        .where(eq(schema.platformSettings.id, existing.id))
        .returning();
      saved = updated;
    } else {
      const [created] = await this.db
        .insert(schema.platformSettings)
        .values({ key, value, updatedBy: actor.id })
        .returning();
      saved = created;
    }

    await this.record(actor.id, null, 'platform.setting_updated', { key });
    return saved;
  }

  async listActivity(page = 1, limit = 20, organisationId?: string) {
    const safeLimit = Math.min(limit, 100);
    const offset = (page - 1) * safeLimit;
    const where = organisationId
      ? eq(schema.platformAuditLogs.organisationId, organisationId)
      : undefined;

    const [rows, totalRows] = await Promise.all([
      this.db
        .select({
          id: schema.platformAuditLogs.id,
          action: schema.platformAuditLogs.action,
          details: schema.platformAuditLogs.details,
          createdAt: schema.platformAuditLogs.createdAt,
          organisationId: schema.platformAuditLogs.organisationId,
          organisationName: schema.organisations.name,
          actorName: schema.users.name,
          actorEmail: schema.users.email,
        })
        .from(schema.platformAuditLogs)
        .leftJoin(
          schema.users,
          eq(schema.platformAuditLogs.actorId, schema.users.id),
        )
        .leftJoin(
          schema.organisations,
          eq(schema.platformAuditLogs.organisationId, schema.organisations.id),
        )
        .where(where)
        .orderBy(desc(schema.platformAuditLogs.createdAt))
        .limit(safeLimit)
        .offset(offset),
      this.db
        .select({ total: count() })
        .from(schema.platformAuditLogs)
        .where(where),
    ]);

    return {
      items: rows,
      ...this.pageMeta(page, safeLimit, Number(totalRows[0]?.total ?? 0)),
    };
  }

  async listAdmins() {
    return this.db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        platformRole: schema.users.platformRole,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(
        or(
          eq(schema.users.platformRole, 'admin'),
          eq(schema.users.platformRole, 'support'),
        ),
      )
      .orderBy(desc(schema.users.createdAt));
  }

  async grantAdmin(actor: PlatformActor, dto: GrantPlatformAdminDto) {
    const email = dto.email.trim().toLowerCase();
    const [user] = await this.db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        platformRole: schema.users.platformRole,
      })
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);

    if (!user) {
      throw new NotFoundException(
        'No account exists for that email. The person must register first.',
      );
    }

    if (user.platformRole !== 'admin') {
      await this.db
        .update(schema.users)
        .set({ platformRole: 'admin', updatedAt: new Date() })
        .where(eq(schema.users.id, user.id));
    }

    await this.record(actor.id, null, 'platform.admin_granted', {
      userId: user.id,
      email: user.email,
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      platformRole: 'admin' as const,
    };
  }

  async revokeAdmin(actor: PlatformActor, userId: string) {
    if (actor.id === userId) {
      throw new BadRequestException('You cannot remove your own platform access');
    }

    const [user] = await this.db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        platformRole: schema.users.platformRole,
      })
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    if (!user || user.platformRole === 'none') {
      throw new NotFoundException('Platform administrator not found');
    }

    await this.db
      .update(schema.users)
      .set({ platformRole: 'none', updatedAt: new Date() })
      .where(eq(schema.users.id, userId));

    await this.record(actor.id, null, 'platform.admin_revoked', {
      userId: user.id,
      email: user.email,
    });

    return { id: user.id, platformRole: 'none' as const };
  }

  private async record(
    actorId: string,
    organisationId: string | null,
    action: string,
    details: Record<string, unknown>,
  ) {
    await this.db.insert(schema.platformAuditLogs).values({
      actorId,
      organisationId,
      action,
      details,
    });
  }

  private pageMeta(page: number, limit: number, total: number) {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      total,
      totalPages,
      page,
      limit,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    };
  }
}
