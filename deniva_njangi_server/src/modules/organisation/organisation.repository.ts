import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { eq } from 'drizzle-orm';

@Injectable()
export class OrganisationRepository extends BaseRepository<
  typeof schema.organisations.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.organisations);
  }

  async findBySlug(slug: string) {
    const result = await this.db
      .select()
      .from(schema.organisations)
      .where(eq(schema.organisations.slug, slug));
    return result[0] || null;
  }

  async findByApiKey(apiKey: string) {
    const result = await this.db
      .select()
      .from(schema.organisations)
      .where(eq(schema.organisations.apiKey, apiKey));
    return result[0] || null;
  }
}
