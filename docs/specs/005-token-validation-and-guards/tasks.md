# 005 Token validation and guards: tasks

Do them in order, one at a time. Tick each box when done.
Requirement numbers (R1, R2...) refer to requirements.md.

## Notes for the agent

- Prerequisite: spec 004 should be completed before starting these tasks.
- Tasks 1 to 5 are yours. Stop after task 5 and tell the user.
- Task 6 is manual (real database), done by the user. Do task 7 only when
  asked.
- Never touch the database, never read or print secrets from `.env`.
- Run commands through Docker (`docker compose exec backend ...`, or
  `docker compose run --rm -T backend ...` if the container is stopped).
- No pt-BR text outside `error-catalog.ts`.
- Do not add dependencies.
- Every endpoint response must use a response DTO (docs/conventions.md).
- If something in design.md does not work, stop and ask.

## Tasks

- [x] **1. Error codes and `UsersService.findById`** (R7, R8, R9, R12)
  - Add `TOKEN_EXPIRED` and `TOKEN_INVALID` to
    `src/common/errors/error-catalog.ts`.
  - Add `findById(id)` to `src/users/users.service.ts` and cover it in
    `src/users/users.service.spec.ts`.
  - Done when: the tests pass.

- [x] **2. `JwtAuthGuard`** (R5, R6, R7, R8, R9, R10, R12, R13)
  - Create `src/auth/types/authenticated-request.ts` and
    `src/auth/guards/jwt-auth.guard.ts` as in design.md.
  - Create `src/auth/guards/jwt-auth.guard.spec.ts` covering missing header,
    malformed header, expired token, invalid signature, missing `sub`,
    deleted user and valid token.
  - Done when: the tests pass.

- [x] **3. `RolesGuard` and `@Auth` / `@CurrentUser` decorators** (R1, R2, R3, R10, R12)
  - Create `src/auth/guards/roles.guard.ts` and
    `src/auth/guards/roles.guard.spec.ts`.
  - Create `src/auth/decorators/auth.decorator.ts` (`@Auth(...roles)`) and
    `src/auth/decorators/current-user.decorator.ts` (`@CurrentUser()`).
  - Done when: the tests pass.

- [x] **4. Global `AuthModule` exports and `GET /auth/me`** (R4, R11)
  - Make `AuthModule` `@Global()`, register and export `JwtAuthGuard` and
    `RolesGuard` (alongside `JwtModule` and `UsersModule`).
  - Add `GET /auth/me` to `src/auth/auth.controller.ts` using `@Auth()`,
    `@CurrentUser()` and `@SerializeOptions({ schema: userResponseSchema })`.
  - Done when: the build succeeds.

- [x] **5. Integration tests** (R1, R2, R3, R6, R7, R8, R9, R11, R12, R14)
  - Extend `src/auth/auth.integration.spec.ts` (including a throwaway
    `@Auth(UserRole.ADMIN)` controller inside the spec file) covering:
    missing header (`401 UNAUTHORIZED`), expired JWT (`401 TOKEN_EXPIRED`),
    invalid JWT (`401 TOKEN_INVALID`), deleted user (`401 TOKEN_INVALID`),
    valid `GET /auth/me` (`200` with exact `UserResponseDto` fields), and
    role check (`403 FORBIDDEN` for customer vs `200` for admin).
  - Done when: `npx tsc --noEmit`, `npm run build`, `npm test` and
    `npm run lint` all pass. Then stop.

- [x] **6. Check against the development database** (manual, by the user)
  - Log in via `POST /auth/login` to obtain an `accessToken`.
  - Call `GET /auth/me` with `Authorization: Bearer <accessToken>` (200
    with the public user), without the header (401 `UNAUTHORIZED`), and
    with a modified token (401 `TOKEN_INVALID`).
  - Done when: all responses match the standard format and status codes.

- [ ] **7. Wrap up** (R15)
  - `docs/authentication.md`: document `@Auth(...roles)`, `@CurrentUser()`,
    `GET /auth/me`, and the token error codes (`UNAUTHORIZED`,
    `TOKEN_EXPIRED`, `TOKEN_INVALID`, `FORBIDDEN`).
  - `README.md`: add `GET /auth/me` (following docs/readme-maintenance.md).
  - `docs/specs/README.md`: set 005 to `done`.
  - Done when: the files are updated.
