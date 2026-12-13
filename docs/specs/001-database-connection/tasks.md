# 001 Database connection: tasks

## Notes for the agent
- Tasks 1 to 6 do not need the real database. In task 3, create `.env`
  with this placeholder: `DATABASE_URL=mysql://user:password@localhost:3306/dbname`
- After task 6 the app cannot start with the placeholder. This is expected
  (requirement 8). Do not try to fix it and do not start the app to check.
- Stop after task 6. Task 7 is manual and done by the user with the real
  `DATABASE_URL`. Do task 8 only when asked.
- Never read, print or ask for real secrets from `.env`.

Do them in order, one at a time. Tick each box when done.
Requirement numbers (R1, R2...) refer to requirements.md.

- [x] **1. Install packages**
  - Run inside the container:
    `docker compose exec backend npm install zod @nestjs/config @nestjs/typeorm typeorm mysql2`
  - Done when: the five packages are in `package.json`, `package-lock.json`
    is updated and `docker compose exec backend npm test` still passes.

- [x] **2. Env schema and validation function** (R1, R2, R3)
  - Create `src/config/env.schema.ts` with the Zod schema (`PORT`,
    `DATABASE_URL`), the `Env` type and `validateEnv`.
  - Create `src/config/env.schema.spec.ts` covering: valid input, missing
    `DATABASE_URL`, wrong protocol, invalid `PORT`, and an error message
    that does not contain the `DATABASE_URL` value.
  - Done when: the new tests pass.

- [x] **3. Env files** (R5)
  - Create `.env.example` with placeholder values and a note that special
    characters in the password must be URL-encoded.
  - Create a local `.env` from it (never committed).
  - Done when: `git status` does not list `.env`, and `.env.example` has
    both variables.

- [x] **4. Wire the config into the app** (R3, R4)
  - In `src/app.module.ts`, import
    `ConfigModule.forRoot({ isGlobal: true, validate: validateEnv })`.
  - In `src/main.ts`, read `PORT` through `ConfigService`.
  - Done when: the app starts with a valid `.env`, and fails at startup
    with a clear message naming the variable (without its value) when
    `DATABASE_URL` is removed. This is a developer-facing startup error in
    English, not an API response.

- [x] **5. Docker Compose reads the env file** (R7)
  - In `docker-compose.yml`, add `env_file: .env` to `backend` and map the
    ports as `"${PORT}:${PORT}"`.
  - This task is authorized to edit `docker-compose.yml`.
  - Done when: `docker compose up --build` starts and the API answers on
    the port set in `.env`.

- [x] **6. Database module** (R6, R8)
  - Create `src/database/database.module.ts` with
    `TypeOrmModule.forRootAsync`, using `ConfigService`: `type: 'mysql'`,
    `url` from `DATABASE_URL`, `autoLoadEntities: true`,
    `synchronize: false`, and a small number of connection retries.
  - Import it in `src/app.module.ts`.
  - Done when: the code builds and the tests pass.

- [x] **6b. Make TLS configurable** (R1, R6, R10)
  - Add `DATABASE_SSL` to the Zod schema in `src/config/env.schema.ts`
    (see design.md), with tests: default `true`, `"true"`, `"false"` and an
    invalid value.
  - Add `DATABASE_SSL=true` to `.env.example`.
  - In `src/database/database.module.ts`, add the `ssl` option only when
    `DATABASE_SSL` is true.
  - Done when: the code builds and the tests pass.

- [x] **7. Check the real connection** (R6, R8, R9)
  - Prerequisite: the IP is allowed on Hostinger (see requirements.md).
  - With the real `DATABASE_URL` in `.env`: `docker compose up` connects
    and the app stays running.
  - With a wrong host in `DATABASE_URL`: the app fails with a clear error
    and does not keep running without a database.
  - Done when: both cases behave as described. This is a manual check.

- [x] **8. Wrap up**
  - Update `README.md` (required variables, how to set up `.env`), following
    docs/readme-maintenance.md.
  - Set the status of 001 to `done` in docs/specs/README.md.
  - Done when: both files are updated.