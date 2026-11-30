import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { eq } from 'drizzle-orm';

@Injectable()
export class DisbursementRepository extends BaseRepository<
  typeof schema.disbursementFormulas.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.disbursementFormulas);
  }

  async findByOrganisation(organisationId: string) {
    return this.db
      .select()
      .from(schema.disbursementFormulas)
      .where(eq(schema.disbursementFormulas.organisationId, organisationId));
  }
}
