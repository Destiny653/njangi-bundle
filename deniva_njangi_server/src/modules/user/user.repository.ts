import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { eq } from 'drizzle-orm';

@Injectable()
export class UserRepository extends BaseRepository<
  typeof schema.users.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.users);
  }

  async findByEmail(email: string) {
    const result = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email));
    return result[0] || null;
  }

  async findByPhone(phone: string) {
    const result = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.phone, phone));
    return result[0] || null;
  }
}
