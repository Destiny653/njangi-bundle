import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { eq, desc, sql } from 'drizzle-orm';

@Injectable()
export class NotificationRepository extends BaseRepository<
  typeof schema.notifications.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.notifications);
  }

  async findByUser(userId: string, page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;

    const [data, countResult] = await Promise.all([
      this.db
        .select()
        .from(schema.notifications)
        .where(eq(schema.notifications.userId, userId))
        .orderBy(desc(schema.notifications.createdAt))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)` })
        .from(schema.notifications)
        .where(eq(schema.notifications.userId, userId)),
    ]);

    const total = Number(countResult[0]?.count || 0);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findByOrganisation(
    organisationId: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const offset = (page - 1) * limit;

    const [data, countResult] = await Promise.all([
      this.db
        .select()
        .from(schema.notifications)
        .where(eq(schema.notifications.organisationId, organisationId))
        .orderBy(desc(schema.notifications.createdAt))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)` })
        .from(schema.notifications)
        .where(eq(schema.notifications.organisationId, organisationId)),
    ]);

    const total = Number(countResult[0]?.count || 0);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async markAsRead(id: number) {
    return this.update(id, { isRead: true });
  }
}
