import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { and, eq, isNull, sql } from 'drizzle-orm';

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

  async findByEmailInsensitive(email: string) {
    const result = await this.db
      .select()
      .from(schema.users)
      .where(sql`LOWER(${schema.users.email}) = ${email.trim().toLowerCase()}`)
      .limit(1);
    return result[0] || null;
  }

  async findByNeonAuthUserId(neonAuthUserId: string) {
    const result = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.neonAuthUserId, neonAuthUserId))
      .limit(1);
    return result[0] || null;
  }

  async linkNeonAuthUserIfUnlinked(userId: string, neonAuthUserId: string) {
    const result = await this.db
      .update(schema.users)
      .set({
        neonAuthUserId,
        isVerified: true,
        updatedAt: new Date(),
      })
      .where(
        and(eq(schema.users.id, userId), isNull(schema.users.neonAuthUserId)),
      )
      .returning();
    return result[0] || null;
  }

  async findNeonAuthIdentity(neonAuthUserId: string) {
    const result = await this.db.execute<{
      id: string;
      name: string | null;
      email: string;
      emailVerified: boolean;
      image: string | null;
    }>(sql`
      SELECT "id", "name", "email", "emailVerified", "image"
      FROM neon_auth."user"
      WHERE "id" = ${neonAuthUserId}
      LIMIT 1
    `);
    return result.rows[0] || null;
  }

  async findByPhone(phone: string) {
    const result = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.phone, phone));
    return result[0] || null;
  }
}
