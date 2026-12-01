import { Module, Global } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless';
import { Pool as NeonPool, neonConfig } from '@neondatabase/serverless';
import { Pool } from 'pg';
import ws from 'ws';
import * as schema from './schemas';
import { ConfigService } from '@nestjs/config';

export const DRIZZLE_PROVIDER = 'DRIZZLE_PROVIDER';

@Global()
@Module({
  providers: [
    {
      provide: DRIZZLE_PROVIDER,
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>('DATABASE_URL');
        if (!databaseUrl) {
          console.warn('[AFLOFI] DATABASE_URL not set — using mock Drizzle db');
          return createMockDb();
        }
        try {
          const isNeon =
            databaseUrl.includes('neon.tech') ||
            databaseUrl.includes('sslmode=require');

          if (isNeon) {
            neonConfig.webSocketConstructor = ws;
            const neonPool = new NeonPool({ connectionString: databaseUrl });
            return drizzleNeon(neonPool, { schema });
          }

          const pool = new Pool({
            connectionString: databaseUrl,
          });
          return drizzle(pool, { schema });
        } catch (err) {
          console.warn(
            '[AFLOFI] Database connection initialization failed — using mock Drizzle db',
            err instanceof Error ? err.message : '',
          );
          return createMockDb();
        }
      },
      inject: [ConfigService],
    },
  ],
  exports: [DRIZZLE_PROVIDER],
})
export class DatabaseModule {}

function createMockDb() {
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    create: async (d: { data?: unknown }) => d?.data ?? {},
    update: async (d: { data?: unknown }) => d?.data ?? {},
    delete: async () => ({}),
  };
  const chainable = (): unknown =>
    new Proxy(() => [], {
      get: (_, prop) => {
        if (prop === 'then') return undefined;
        if (prop === 'query') return new Proxy({}, { get: () => noOp });
        if (prop === 'execute') return async () => [];
        if (prop === 'transaction') {
          return async (cb: (tx: unknown) => Promise<unknown>) => cb(createMockDb());
        }
        return chainable();
      },
      apply: () => chainable(),
    });
  return new Proxy(
    {},
    {
      get: (_, prop) => {
        if (prop === 'query') return new Proxy({}, { get: () => noOp });
        if (prop === 'transaction') {
          return async (cb: (tx: unknown) => Promise<unknown>) => cb(createMockDb());
        }
        return chainable();
      },
    },
  );
}
