# 003 Exception filter: tasks

Do them in order, one at a time. Tick each box when done.
Requirement numbers (R1, R2...) refer to requirements.md.

## Notes for the agent
- Tasks 1 to 10 are yours. Stop after task 10 and tell the user.
- Tasks 11 are manual, done by the user against the development
  database. Do task 10 only after the user says the migration was
  generated, and task 12 only when asked.
- Never run `migration:run` or `migration:revert`, and never touch the
  database yourself.
- Never read, print or ask for secrets from `.env`.
- Run commands through Docker (`docker compose exec backend ...`).
- Do not add dependencies. If the custom error option of the installed
  Zod version is unclear, read its docs before writing schemas.
- No pt-BR text outside `error-catalog.ts`.
- If something in design.md does not work, stop and ask.

## Tasks

- [x] **1. Error catalog and response types** (R2)
  - Create `error-catalog.ts` with `ERROR_MESSAGES` (the nine codes in
    requirements.md), `ErrorCode` and `errorCode()`, and
    `error-response.ts`.
  - Create `error-catalog.spec.ts`.
  - Done when: the tests pass.

- [x] **2. Exceptions** (R4)
  - Create the base class and the six subclasses in
    `src/common/errors/exceptions/`, one file each.
  - Create `exceptions.spec.ts`.
  - Done when: the tests pass.

- [x] **3. Validation factory** (R5)
  - Create `validation-exception.factory.ts` and its spec.
  - Done when: the tests pass, including several issues at once, nested
    paths and the `VALIDATION_ERROR` fallback.

- [x] **4. Error conversion** (R6, R7, R8, R9)
  - Create `unique-constraints.ts` and `to-project-exception.ts`.
  - Create `to-project-exception.spec.ts`, one test per row of the table
    in design.md. Use fake `QueryFailedError` objects.
  - Done when: the tests pass.

- [x] **5. Filter** (R1, R3, R9, R10)
  - Create `all-exceptions.filter.ts` with the logging rules of design.md.
  - Create `all-exceptions.filter.spec.ts`.
  - Done when: the tests pass, including "no sensitive data in the
    response" and "no duplicated value in the logs".

- [x] **6. Module and registration** (R3)
  - Create `errors.module.ts` (global, `APP_FILTER` and `APP_PIPE`) and
    import it in `src/app.module.ts`.
  - Done when: the build succeeds and all tests pass.

- [x] **7. Integration test** (R1, R5, R8, R12)
  - Create the integration test described in design.md. The throwaway
    controller lives only inside the spec file.
  - Done when: the test passes and shows the standard format for an
    unknown route, an invalid body with two errors, and a thrown
    `ResourceConflictException`.

- [x] **8. Name the unique constraints** (R6)
  - In `src/users/entities/user.entity.ts`, replace `unique: true` on
    `email` and `cpf` with `@Unique('UQ_users_email', ['email'])` and
    `@Unique('UQ_users_cpf', ['cpf'])`.
  - Done when: the build succeeds. Then stop.

- [x] **9. Generate the migration**
  - Run: `docker compose exec backend npm run migration:generate -- src/database/migrations/NameUserUniqueConstraints`
  - Done when: a new migration file exists.

- [x] **10. Review the migration**
  - It must only replace the two unique indexes on `users` with the named
    ones, and `down` must restore the previous state. If it contains
    anything else, stop and ask. Do not run it.
  - Done when: the file matches this description.

- [x] **11. Run the migration** (manual, by the user)
  - `docker compose exec backend npm run migration:run`, check the index
    names in the TiDB Cloud console, then `migration:revert` and
    `migration:run` again.
  - Done when: run, revert and run again all succeed.

- [x] **12. Wrap up**
  - `docs/conventions.md`: add how to throw errors (use the exception
    classes with a code, no `try/catch` to format errors) and where the
    codes live.
  - `docs/database.md`: add the rule that unique constraints are named
    `UQ_<table>_<column>` and registered in `unique-constraints.ts`.
  - `README.md`: update only if needed (docs/readme-maintenance.md).
  - `docs/specs/README.md`: set 003 to `done`.
  - Done when: the files are updated.