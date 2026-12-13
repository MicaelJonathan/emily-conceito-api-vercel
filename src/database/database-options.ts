import type { DataSourceOptions } from 'typeorm';
import type { Env } from '../config/env.schema.js';

export interface SharedDatabaseOptions {
  type: 'mysql';
  url: string;
  synchronize: false;
  ssl?: {
    minVersion: string;
    rejectUnauthorized: boolean;
  };
}

export function buildDatabaseOptions(
  env: Pick<Env, 'DATABASE_URL' | 'DATABASE_SSL'>,
): SharedDatabaseOptions {
  return {
    type: 'mysql',
    // Never log this value: it contains the database password.
    url: env.DATABASE_URL,
    synchronize: false,
    // TLS with certificate validation. Never set rejectUnauthorized: false.
    ...(env.DATABASE_SSL && {
      ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    }),
  } satisfies DataSourceOptions;
}
