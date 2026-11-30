import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { eq } from 'drizzle-orm';

@Injectable()
export class FundRepository extends BaseRepository<
  typeof schema.funds.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.funds);
  }

  async findByOrganisation(organisationId: string) {
    return this.db
      .select()
      .from(schema.funds)
      .where(eq(schema.funds.organisationId, organisationId));
  }
}
