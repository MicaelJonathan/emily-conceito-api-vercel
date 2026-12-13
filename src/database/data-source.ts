import { DataSource } from 'typeorm';
import { validateEnv } from '../config/env.schema.js';
import { buildDatabaseOptions } from './database-options.js';
import { entities } from './entities.js';

const env = validateEnv(process.env);

export const appDataSource = new DataSource({
  ...buildDatabaseOptions(env),
  entities,
  migrations: ['dist/database/migrations/*.js'],
});
