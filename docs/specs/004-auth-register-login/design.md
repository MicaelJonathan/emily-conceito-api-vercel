# 004 Register and login: design

## Packages
`@nestjs/jwt` and `bcryptjs`.
- Before installing, check that the `@nestjs/jwt` version supports this
  Nest version. The project uses `legacy-peer-deps`, so npm will not warn
  about an incompatible one.
- If `bcryptjs` has no bundled TypeScript types, stop and ask. Do not add
  `@types` packages on your own.

## Files
- `src/config/env.schema.ts`: add `JWT_SECRET` and `JWT_EXPIRES_IN`.
- `src/common/validation/cpf.ts`: `normalizeCpf` and `isValidCpf`.
- `src/auth/auth.schemas.ts`: `registerSchema` and `loginSchema`.
- `src/auth/password-hasher.service.ts`: `PasswordHasherService`.
- `src/users/users.service.ts`: used only through `UsersModule`.
- `src/users/public-user.ts`: `toPublicUser(user)`.
- `src/auth/auth.service.ts`, `auth.controller.ts`, `auth.module.ts`.
- `src/common/errors/error-catalog.ts`: the new codes.
- `src/app.module.ts`: imports `AuthModule`. `.env.example`.

## Environment
- `JWT_SECRET`: string, at least 32 characters.
- `JWT_EXPIRES_IN`: matches `^\d+[smhd]$`, default `1h`.
- Add both to `.env.example` as placeholders, with the command to
  generate a secret (`openssl rand -base64 48`).

## CPF (`cpf.ts`)
- `normalizeCpf(input)`: removes `.` and `-`; returns the digits.
- `isValidCpf(digits)`: 11 digits, not all equal, and both check digits
  correct.

## Schemas (`auth.schemas.ts`)
- Zod schemas. Each rule reports its code with `errorCode('...')` (see
  spec 003). Required fields report `FIELD_REQUIRED`.
- `registerSchema`: `name` (trim, 2 to 120), `email` (trim, lowercase,
  valid, up to 255), `cpf` (normalize, then valid), `password` (rules
  below). Unknown keys, such as `role`, are stripped.
- Password rules are separate checks, so several can fail at once: length
  at least 8, at least one Unicode letter and one digit, and
  `Buffer.byteLength` at most 72.
- `loginSchema`: `email` (trim, lowercase) and `password`, both only
  required strings.
- Inferred types are the DTOs.

## Password hashing (`PasswordHasherService`)
- `hash(plain)`: bcrypt with cost 11, a constant in the file. The
  constructor accepts a cost so tests can use a low one.
- `verify(plain, hash | null)`: when the hash is `null`, compares against
  a dummy hash created once with the same cost, and returns `false`.

## Users service
- `findConflicts(email, cpf)`: returns which of the two already exist.
- `create({ name, email, cpf, passwordHash })`: role is `customer`.
- `findByEmailWithPassword(email)`: loads the user including
  `passwordHash` (the column is `select: false`, so it must be requested
  explicitly). Used only by login.

## Auth service
- `register(dto)`:
  1. `findConflicts`. If there is any, throw `ResourceConflictException`
     with one error per conflicting field. If it only accepts one code, make
     it accept a list (small change in the spec 003 file).
  2. Hash the password, create the user, return `toPublicUser`.
- `login(dto)`:
  1. `findByEmailWithPassword`, then `verify(dto.password, user?.passwordHash ?? null)`.
  2. If no user or not valid: `AuthenticationException('INVALID_CREDENTIALS')`.
  3. `jwtService.signAsync({ sub: user.id })` and return `{ accessToken }`.
- No `try/catch` and no other `throw`.

## JWT module
- `JwtModule.registerAsync` with `ConfigService`: `secret` from
  `JWT_SECRET`, `signOptions.expiresIn` from `JWT_EXPIRES_IN`.
- `AuthModule` exports `JwtModule`, so the guard of spec 005 can verify
  tokens.

## Controller
- `POST /auth/register` (201) and `POST /auth/login` (200), with
  `@Body({ schema: ... })`.
- No `try/catch`, no `throw`: errors come from the services and the pipe.

## Security notes
- The payload has only `sub`: the guard of spec 005 loads the user, so a
  deleted user or a role change takes effect immediately.
- Never log the body of these endpoints, and never include the hash in
  any response.
- The database duplicate-key path (simultaneous requests) is covered only
  by unit tests, since the pre-check catches normal duplicates.

## To verify
- `@nestjs/jwt` works with this Nest version in this ESM project, and the
  import syntax of `bcryptjs`.
- If something here does not work, stop and ask.

## Tests
- `cpf.spec.ts`: valid with and without punctuation, wrong check digits,
  all-equal digits, wrong length.
- `auth.schemas.spec.ts`: all errors at once (invalid email and short
  password), password rules (letters, numbers, no uppercase needed, 72
  bytes), `role` stripped.
- `password-hasher.service.spec.ts`: hash differs from the plain password,
  verify true and false, `null` hash returns false.
- `auth.service.spec.ts` (mocked `UsersService`): register with conflicts
  on one or both fields, role is `customer`, response has no hash or
  CPF, login success, same error for unknown email and wrong password.
- `auth.integration.spec.ts` (Nest testing module with the real filter and
  pipe, `UsersService` mocked, no database): register 201, register with
  invalid body returns the error list, login 200 with a token whose payload
  has only `sub`, login 401 `INVALID_CREDENTIALS`.