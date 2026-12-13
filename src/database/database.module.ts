import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Env } from '../config/env.schema.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        type: 'mysql',
        // Never log this value: it contains the database password.
        url: config.get('DATABASE_URL', { infer: true }),
        autoLoadEntities: true,
        synchronize: false,
        // TLS with certificate validation. Never set rejectUnauthorized: false.
        ...(config.get('DATABASE_SSL', { infer: true }) && {
          ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
        }),
        // Fail fast when the database is unreachable instead of retrying
        // for a long time (default is 10 attempts).
        retryAttempts: 3,
        retryDelay: 3000,
      }),
    }),
  ],
})
export class DatabaseModule { }
