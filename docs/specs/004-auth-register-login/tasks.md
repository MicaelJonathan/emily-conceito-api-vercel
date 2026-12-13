# 004 Register and login: tasks

Do them in order, one at a time. Tick each box when done.
Requirement numbers (R1, R2...) refer to requirements.md.

## Notes for the agent
- Tasks 1 to 5 are yours. Stop after task 5 and tell the user.
- Task 6 is manual (real database), done by the user. Do task 7 only when
  asked.
- Never touch the database, never read or print secrets from `.env`.
- Run commands through Docker (`docker compose exec backend ...`).
- No pt-BR text outside `error-catalog.ts`.
- Do not add dependencies other than the two in design.md.
- If something in design.md does not work, stop and ask.

## Tasks

- [ ] **1. Packages and environment** (R11, R12)
  - Install `@nestjs/jwt` and `bcryptjs` (see design.md for the checks).
  - Add `JWT_SECRET` and `JWT_EXPIRES_IN` to the env schema, with tests
    (missing secret, short secret, invalid expiry, default), and to
    `.env.example`.
  - Done when: the tests pass. Tell the user to add a real `JWT_SECRET`
    to `.env`.

- [ ] **2. Error codes, CPF and schemas** (R1, R2, R5, R6, R8)
  - Add the new codes to `error-catalog.ts`.
  - Create `cpf.ts`, `auth.schemas.ts` and their specs.
  - Done when: the tests pass.

- [ ] **3. Password hasher and users service** (R3, R4)
  - Create `PasswordHasherService`, `UsersService`, `public-user.ts` and
    their specs. Export `UsersService` from `UsersModule`.
  - Done when: the tests pass.

- [ ] **4. Auth service** (R3, R4, R5, R7, R9, R10, R11)
  - Create `AuthService` and its spec, following design.md.
  - If `ResourceConflictException` accepts only one code, extend it to
    accept a list, with a test.
  - Done when: the tests pass.

- [ ] **5. Controller, module and integration tests** (R10, R13, R15)
  - Create `AuthController` and `AuthModule` (with `JwtModule`), import it
    in `AppModule`, and create `auth.integration.spec.ts`.
  - Done when: the build succeeds and all tests pass. Then stop.

- [ ] **6. Check against the development database** (manual, by the user)
  - Put a real `JWT_SECRET` in `.env` and run
    `docker compose up -d --force-recreate`.
  - With curl or Postman: register (201), check the new row in the TiDB
    console (`password_hash` starts with `$2`), register the same data
    again (409 listing both email and CPF), send an invalid body (400 with
    several errors), log in (200 with a token), and try a wrong password
    and an unknown email (the same 401).
  - Done when: all of it behaves as described.

- [ ] **7. Wrap up**
  - `docs/authentication.md`: replace the "ask before choosing packages"
    line with the decisions of this spec (`@nestjs/jwt`, `bcryptjs`, cost
    11, payload with `sub` only, password rules, endpoints).
  - `README.md`: add the two endpoints and the new variables
    (docs/readme-maintenance.md).
  - `docs/specs/README.md`: set 004 to `done`.
  - Done when: the files are updated.