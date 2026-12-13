# 002 User entity: design

## Packages
None. The `typeorm` package already includes the migration CLI.

## Files
- `src/users/user-role.enum.ts`: the `UserRole` enum (`customer`, `admin`).
- `src/users/entities/user.entity.ts`: the `User` entity.
- `src/users/users.module.ts`: registers the entity, no controllers.
- `src/database/database-options.ts`: `buildDatabaseOptions(env)`, the
  TypeORM options shared by the app and the CLI (url, ssl, synchronize).
- `src/database/entities.ts`: the list of entities, used only by the CLI.
- `src/database/data-source.ts`: the `DataSource` used by the CLI.
- `src/database/migrations/`: migration files.
- `src/database/database.module.ts`: changed to use
  `buildDatabaseOptions`, so the options are written only once.
- `src/app.module.ts`: imports `UsersModule`.
- `package.json`: migration scripts.

## Entity
- `@Entity('users')`.
- Properties are camelCase English. Columns get an explicit snake_case
  `name` in each decorator (no naming-strategy package).
- `id`: `@PrimaryGeneratedColumn('uuid')`.
- `name`: varchar(120).
- `email`: varchar(255), unique.
- `passwordHash`: column `password_hash`, varchar(255), `select: false`.
- `role`: enum from `UserRole`, default `customer`.
- `cpf`: char(11), unique.
- `createdAt` and `updatedAt`: `@CreateDateColumn` and `@UpdateDateColumn`,
  columns `created_at` and `updated_at`.
- No relations yet, so `Relation<T>` is not needed.

## Shared database options
- `buildDatabaseOptions(env)` returns the options common to the app and the
  CLI: `type: 'mysql'`, `url`, `synchronize: false`, and the `ssl` option
  when `DATABASE_SSL` is true (see docs/database.md).
- `DatabaseModule` adds `autoLoadEntities: true` and the retry settings on
  top of it.
- `data-source.ts` adds `entities` (from `entities.ts`) and
  `migrations: ['dist/database/migrations/*.js']`.

## Running migrations
- The CLI runs the compiled JavaScript in `dist/`, so no extra TypeScript
  runner is needed. Every script builds first.
- `data-source.ts` is outside Nest's dependency injection. It calls
  `validateEnv(process.env)` directly, so it gets the same validated
  `DATABASE_URL` and `DATABASE_SSL`. This is the only place besides
  `ConfigModule` that reads `process.env`. It never prints the values.
- The variables already exist inside the container (Compose `env_file`),
  so no `dotenv` package is needed.
- Scripts in `package.json`:
  - `migration:generate`: build, then
    `typeorm migration:generate -d dist/database/data-source.js`.
    Usage: `npm run migration:generate -- src/database/migrations/CreateUsers`
  - `migration:run`: build, then
    `typeorm migration:run -d dist/database/data-source.js`.
  - `migration:revert`: build, then
    `typeorm migration:revert -d dist/database/data-source.js`.
- Commands are always run through Docker:
  `docker compose exec backend npm run migration:run`.

## Migration
- The first migration is generated from the entity, then reviewed by hand
  before running. It must create `users` with the unique constraints and
  must be revertible (`down` drops the table).
- The SQL uses only portable types, so it works on TiDB Cloud (development)
  and MySQL (production). The production MySQL still has to be checked
  before deploy.

## Two things to verify during the tasks
- That the TypeORM CLI can load `dist/database/data-source.js` in this ESM
  project.
- That `nest build` writes one file per source file into `dist/` (flat,
  with `database/` at the top level), so the `migrations` path matches.
- If either fails, stop and ask. Do not add `ts-node` or another
  dependency without approval.

## Tests
- Unit test for `buildDatabaseOptions`: with `DATABASE_SSL` true it sets
  `ssl`, with false it does not, and `synchronize` is always false.
- The migration is checked manually against the development database:
  run it, confirm the table, revert it, run it again.