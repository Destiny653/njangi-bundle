import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { eq, and, gt } from 'drizzle-orm';

@Injectable()
export class OtpRepository extends BaseRepository<
  typeof schema.otps.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.otps);
  }

  async findValidOtp(identifier: string, code: string, type: string) {
    const result = await this.db
      .select()
      .from(schema.otps)
      .where(
        and(
          eq(schema.otps.identifier, identifier),
          eq(schema.otps.code, code),
          eq(schema.otps.type, type),
          gt(schema.otps.expiresAt, new Date()),
        ),
      );
    return result[0] || null;
  }

  async deleteByIdentifier(identifier: string, type: string) {
    return this.db
      .delete(schema.otps)
      .where(
        and(eq(schema.otps.identifier, identifier), eq(schema.otps.type, type)),
      );
  }
}
