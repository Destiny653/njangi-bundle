import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { eq, and, gte, lte } from 'drizzle-orm';

@Injectable()
export class SessionRepository extends BaseRepository<
  typeof schema.sessions.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.sessions);
  }

  async findByOrganisation(organisationId: string, duration?: string) {
    if (duration) {
      const year = parseInt(duration);
      if (!isNaN(year)) {
        const startDate = new Date(`${year}-01-01T00:00:00.000Z`);
        const endDate = new Date(`${year}-12-31T23:59:59.999Z`);

        return this.db
          .select()
          .from(schema.sessions)
          .where(
            and(
              eq(schema.sessions.organisationId, organisationId),
              gte(schema.sessions.date, startDate),
              lte(schema.sessions.date, endDate),
            ),
          )
          .orderBy(schema.sessions.date);
      }
    }

    return this.db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.organisationId, organisationId))
      .orderBy(schema.sessions.date);
  }

  async findByCode(code: string) {
    const result = await this.db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.code, code));
    return result[0] || null;
  }

  async createMany(data: (typeof schema.sessions.$inferInsert)[]) {
    for (const session of data) {
      if (!session.code) {
        session.code = await this.generateUniqueCode();
      }
    }
    return this.db.insert(schema.sessions).values(data).returning();
  }

  private async generateUniqueCode(): Promise<string> {
    const prefix = 'SES';
    const randomPart = Math.floor(1000 + Math.random() * 9000).toString(); // 4 digits
    const code = `${prefix}${randomPart}`;

    const existing = await this.findByCode(code);
    if (existing) {
      return this.generateUniqueCode();
    }
    return code;
  }
}
