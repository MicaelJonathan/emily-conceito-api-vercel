# 002 User entity: tasks

Do them in order, one at a time. Tick each box when done.
Requirement numbers (R1, R2...) refer to requirements.md.

## Notes for the agent
- Tasks 1 to 5 are yours. Stop after task 5 and tell the user.
- Tasks 6 and 8 are manual, done by the user against the development
  database. Do task 7 only after the user says the migration was
  generated, and task 9 only when asked.
- Never run `migration:run` or `migration:revert`, and never touch the
  database yourself.
- Never read, print or ask for secrets from `.env`.
- Run commands through Docker. If the app container is not running, use
  `docker compose run --rm backend <command>`.
- `synchronize` stays off. Do not add dependencies.
- If something in design.md does not work, stop and ask.

## Tasks

- [x] **1. Role enum and entity** (R1, R2, R3, R4)
  - Create `src/users/user-role.enum.ts` and
    `src/users/entities/user.entity.ts` as described in design.md.
  - Done when: `docker compose exec backend npm run build` succeeds.

- [x] **2. Users module** (R6)
  - Create `src/users/users.module.ts`, registering `User` with
    `TypeOrmModule.forFeature([User])`. No controllers or services.
  - Import it in `src/app.module.ts`.
  - Done when: the build succeeds.

- [x] **3. Shared database options** (R9)
  - Create `src/database/database-options.ts` with `buildDatabaseOptions(env)`.
  - Change `src/database/database.module.ts` to use it, keeping
    `autoLoadEntities: true` and the retry settings there.
  - Create `src/database/database-options.spec.ts`: `ssl` is set when
    `DATABASE_SSL` is true, absent when false, and `synchronize` is always
    false.
  - Done when: the new tests pass and the existing ones still pass.

- [x] **4. CLI data source** (R7)
  - Create `src/database/entities.ts` (exports `[User]`) and
    `src/database/data-source.ts` as described in design.md.
  - The data source must not print any value from the environment.
  - Done when: the build succeeds and `dist/database/data-source.js`
    exists.

- [x] **5. Migration scripts** (R7)
  - Add `migration:generate`, `migration:run` and `migration:revert` to
    `package.json`, as in design.md.
  - Check that `dist/database/` has the compiled files at the top level of
    `dist/` (design.md, "Two things to verify").
  - Done when: the scripts exist and the `dist/` layout matches the
    `migrations` path. Then stop.

- [x] **6. Generate the migration** (R8) (manual, by the user)
  - Run: `docker compose exec backend npm run migration:generate -- src/database/migrations/CreateUsers`
  - Done when: a migration file exists in `src/database/migrations/`.
    This also confirms that the CLI loads the data source.

- [x] **7. Review the migration** (R2, R4, R8)
  - Read the generated file and compare it with the table in
    requirements.md: columns, types, `NOT NULL`, the unique constraints on
    `email` and `cpf`, the `role` enum and its default, and that `down`
    drops the table.
  - Fix only what does not match the spec. If the file contains changes
    unrelated to `users`, stop and ask.
  - Done when: the migration matches requirements.md. Do not run it.

- [x] **8. Run and revert the migration** (R8, R10) (manual, by the user)
  - `docker compose exec backend npm run migration:run`
  - Check the `users` table in the TiDB Cloud console.
  - `docker compose exec backend npm run migration:revert`, then
    `migration:run` again.
  - Done when: run, revert and run again all succeed, and the table exists
    at the end.

- [x] **9. Wrap up**
  - `docs/database.md`: add the migration commands, the rule that new
    entities must be added to `src/database/entities.ts`, and
    `buildDatabaseOptions`.
  - `docs/validation.md`: note that `data-source.ts` passes `process.env` to
    `validateEnv`.
  - `README.md`: add the migration commands (see docs/readme-maintenance.md).
  - `docs/specs/README.md`: set 002 to `done`.
  - Done when: all four files are updated.