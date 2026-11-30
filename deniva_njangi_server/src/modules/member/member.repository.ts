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
    return this.db
      .select()
      .from(schema.members)
      .where(eq(schema.members.organisationId, organisationId));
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
}
