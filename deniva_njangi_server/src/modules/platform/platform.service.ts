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
          accessStatus: schema.organisations.accessStatus,
          createdAt: schema.organisations.createdAt,
        })
        .from(schema.organisations)
        .orderBy(desc(schema.organisations.createdAt))
        .limit(6),
      this.listActivity(1, 8),
    ]);

    const access = { active: 0, restricted: 0, suspended: 0 };
    for (const row of organisationRows) {
      access[row.accessStatus] = Number(row.total);
    }

    return {
      organisations: {
        total: access.active + access.restricted + access.suspended,
        ...access,
      },
      members: Number(memberRows[0]?.total ?? 0),
      funds: Number(fundRows[0]?.total ?? 0),
      transactionsLast30Days: Number(transactionRows[0]?.total ?? 0),
      completedVolumeLast30Days: volumeRows[0]?.volume ?? '0',
      recentOrganisations,
      recentActivity: recentActivity.items,
    };
  }

  async listOrganisations(query: PlatformOrganisationQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 10, 100);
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

    const [members, funds, sessions, transactions, volume, recentTransactions] =
      await Promise.all([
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
          .innerJoin(
            schema.members,
            eq(schema.transactions.memberId, schema.members.id),
          )
          .where(eq(schema.members.organisationId, id)),
        this.db
          .select({
            volume: sql<string>`coalesce(sum(${schema.transactions.amount}), 0)`,
          })
          .from(schema.transactions)
          .innerJoin(
            schema.members,
            eq(schema.transactions.memberId, schema.members.id),
          )
          .where(
            and(
              eq(schema.members.organisationId, id),
              eq(schema.transactions.status, 'completed'),
            ),
          ),
        this.db
          .select({
            id: schema.transactions.id,
            amount: schema.transactions.amount,
            type: schema.transactions.type,
            status: schema.transactions.status,
            createdAt: schema.transactions.createdAt,
          })
          .from(schema.transactions)
          .innerJoin(
            schema.members,
            eq(schema.transactions.memberId, schema.members.id),
          )
          .where(eq(schema.members.organisationId, id))
          .orderBy(desc(schema.transactions.createdAt))
          .limit(8),
      ]);

    const activity = await this.listActivity(1, 8, id);

    return {
      organisation,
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
        accessStatus: dto.accessStatus,
        accessReason: dto.accessStatus === 'active' ? null : reason,
        accessUpdatedAt: new Date(),
        accessUpdatedBy: actor.id,
        updatedAt: new Date(),
      })
      .where(eq(schema.organisations.id, id))
      .returning({
        id: schema.organisations.id,
        name: schema.organisations.name,
        slug: schema.organisations.slug,
        accessStatus: schema.organisations.accessStatus,
        accessReason: schema.organisations.accessReason,
        accessUpdatedAt: schema.organisations.accessUpdatedAt,
      });

    await this.record(actor.id, id, 'organisation.access_updated', {
      name: existing.name,
      accessStatus: dto.accessStatus,
      reason,
    });

    return updated;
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
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(eq(schema.users.platformRole, 'admin'))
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

    if (!user || user.platformRole !== 'admin') {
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
