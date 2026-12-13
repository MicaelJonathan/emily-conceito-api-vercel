# Database (MySQL + TypeORM)

- MySQL, accessed through TypeORM (`@nestjs/typeorm`, driver `mysql2`).
- Register entities through `TypeOrmModule.forFeature()` in each module
  (with `autoLoadEntities: true` in `DatabaseModule`) and also add every
  new entity to `src/database/entities.ts` for the TypeORM CLI; do not rely
  on glob paths for entities.
- Entity properties are camelCase English; database columns are snake_case,
  set explicitly with `name` in each column decorator (no naming-strategy
  package).
- Name unique constraints explicitly as `UQ_<table>_<column>` using
  `@Unique('UQ_<table>_<column>', ['<property>'])` on the entity (not
  `unique: true` on `@Column`), and register each constraint in
  `src/common/errors/unique-constraints.ts` so MySQL duplicate-key errors
  (`errno 1062`) map to the right `409` error code and field.
- This project is ESM: in entity relations, type the property with
  TypeORM's `Relation<T>` wrapper to avoid circular import problems.
- Schema changes go through migrations. Never enable `synchronize`
  outside quick local experiments, and never edit an existing migration.
- Inside Docker Compose, the database host is the MySQL service name
  from `docker-compose.yml`, never `localhost`.
- Credentials come from environment variables, never hardcoded.
- The connection uses a single `DATABASE_URL` variable (TypeORM `url`
  option). Never log it, because it contains the password.
- TLS is controlled by `DATABASE_SSL` (default `true`). The development
  database (TiDB Cloud) requires it. Never disable certificate validation
  (`rejectUnauthorized: false`).
- Common connection options (`type`, `url`, `synchronize: false`, `ssl`) live
  in `buildDatabaseOptions` (`src/database/database-options.ts`), shared by
  `DatabaseModule` and `src/database/data-source.ts`.

## Migrations
Run migration commands inside the container:
- Generate: `docker compose exec backend npm run migration:generate -- src/database/migrations/<Name>`
- Run: `docker compose exec backend npm run migration:run`
- Revert: `docker compose exec backend npm run migration:revert`

Review every generated migration before running it.