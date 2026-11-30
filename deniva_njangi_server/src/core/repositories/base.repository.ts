import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';

export abstract class BaseRepository<
  T extends { id: any },
  TSchema extends Record<string, any>,
> {
  constructor(
    protected readonly db: NodePgDatabase<TSchema>,
    protected readonly table: any,
  ) {}

  async findAll(): Promise<T[]> {
    const result = await this.db.select().from(this.table);
    return result as T[];
  }

  async findPaginated(
    page: number,
    limit: number,
  ): Promise<{ data: T[]; total: number }> {
    const offset = (page - 1) * limit;

    const data = await this.db
      .select()
      .from(this.table)
      .limit(limit)
      .offset(offset);

    const all = await this.db.select().from(this.table);
    const total = all.length;

    return {
      data: data as T[],
      total,
    };
  }

  async findById(id: any): Promise<T | null> {
    const result = await this.db
      .select()
      .from(this.table)
      .where(eq(this.table['id'], id));
    return (result[0] as T) || null;
  }

  async create(data: any): Promise<T> {
    const result = await this.db.insert(this.table).values(data).returning();
    return result[0] as T;
  }

  async update(id: any, data: any): Promise<T | null> {
    const result = await this.db
      .update(this.table)
      .set(data)
      .where(eq(this.table['id'], id))
      .returning();
    return (result[0] as T) || null;
  }

  async remove(id: any): Promise<boolean> {
    const result = (await this.db
      .delete(this.table)
      .where(eq(this.table['id'], id))
      .returning()) as any[];
    return result.length > 0;
  }
}
