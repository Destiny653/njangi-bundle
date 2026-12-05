import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { eq, and } from 'drizzle-orm';

@Injectable()
export class MemberRepository extends BaseRepository<
  typeof schema.members.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.members);
  }

  async findByOrganisation(organisationId: string) {
    const rows = await this.db
      .select({
        member: schema.members,
        user: {
          id: schema.users.id,
          name: schema.users.name,
          code: schema.users.code,
          email: schema.users.email,
          phone: schema.users.phone,
          avatarUrl: schema.users.avatarUrl,
          isVerified: schema.users.isVerified,
        },
      })
      .from(schema.members)
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .where(eq(schema.members.organisationId, organisationId));

    return rows.map((r) => ({
      ...r.member,
      user: r.user,
    }));
  }

  async findByIdWithUser(id: string) {
    const rows = await this.db
      .select({
        member: schema.members,
        user: {
          id: schema.users.id,
          name: schema.users.name,
          code: schema.users.code,
          email: schema.users.email,
          phone: schema.users.phone,
          avatarUrl: schema.users.avatarUrl,
          isVerified: schema.users.isVerified,
        },
      })
      .from(schema.members)
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .where(eq(schema.members.id, id))
      .limit(1);

    if (!rows[0]) return null;
    return {
      ...rows[0].member,
      user: rows[0].user,
    };
  }

  async findMemberInOrganisation(userId: string, organisationId: string) {
    const result = await this.db
      .select()
      .from(schema.members)
      .where(
        and(
          eq(schema.members.userId, userId),
          eq(schema.members.organisationId, organisationId),
        ),
      );
    return result[0] || null;
  }

  async hasActiveMembership(userId: string) {
    const result = await this.db
      .select({ id: schema.members.id })
      .from(schema.members)
      .where(
        and(
          eq(schema.members.userId, userId),
          eq(schema.members.status, 'active'),
        ),
      )
      .limit(1);
    return result.length > 0;
  }
}
