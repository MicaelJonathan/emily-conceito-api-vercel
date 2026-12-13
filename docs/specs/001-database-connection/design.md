# 001 Database connection: design

## Packages to add
`zod`, `@nestjs/config`, `@nestjs/typeorm`, `typeorm`, `mysql2`
(installed inside the container, see docs/environment.md).

## Files
- `src/config/env.schema.ts`: the Zod schema, the `Env` type and a
  `validateEnv` function.
- `src/database/database.module.ts`: the TypeORM connection.
- `src/app.module.ts`: imports `ConfigModule` and `DatabaseModule`.
- `src/main.ts`: reads `PORT` from the validated config.
- `.env.example`, `.env` (git-ignored), `docker-compose.yml`.

## Environment validation
- `validateEnv` receives the raw variables, validates them with the Zod
  schema and returns the typed result.
  - `PORT`: integer between 1 and 65535.
  - `DATABASE_URL`: valid URL with the `mysql` protocol.
- On failure it throws one error listing each invalid variable and a short
  reason. It never includes the received value.
- `ConfigModule.forRoot({ isGlobal: true, validate: validateEnv })` runs the
  validation at startup. Everything else reads configuration through
  `ConfigService`, typed with `Env`.
- `DATABASE_SSL`: the string `true` or `false`, default `true`, converted
  to a boolean. Do not use `z.coerce.boolean()`: it turns the string
  `"false"` into `true`.

## Database connection
- `DatabaseModule` uses `TypeOrmModule.forRootAsync`, injecting
  `ConfigService`.
- Options: `type: 'mysql'`, `url` from `DATABASE_URL`,
  `autoLoadEntities: true`, `synchronize: false`.
- When `DATABASE_SSL` is true, also set
  `ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true }`. Never set
  `rejectUnauthorized: false`.
- Connection retries are limited (a few attempts, a few seconds apart) so
  an unreachable database fails quickly with a clear error.

## Docker Compose
- The `backend` service loads the variables with `env_file: .env`.
- The port mapping uses `PORT` on both sides, so the host and the
  container always match.
- No database service is added.

## Tests
- Unit tests for `validateEnv`: valid input, missing `DATABASE_URL`,
  wrong protocol, invalid `PORT`, and an error message that does not
  contain the `DATABASE_URL` value.
- The real connection is checked manually with `docker compose up`.