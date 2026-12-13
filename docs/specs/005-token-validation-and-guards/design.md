# 005 Token validation and guards: design

## Packages
None. `@nestjs/jwt` (already installed in spec 004) exports `JwtService` and
`TokenExpiredError`, and `@nestjs/common` / `@nestjs/core` provide
`CanActivate`, `Reflector`, `applyDecorators`, `SetMetadata`, `UseGuards`
and `createParamDecorator`.

## Files
- `src/common/errors/error-catalog.ts`: add `TOKEN_EXPIRED` and
  `TOKEN_INVALID`.
- `src/users/users.service.ts`: add `findById(id)`.
- `src/auth/guards/jwt-auth.guard.ts`: `JwtAuthGuard` (verifies Bearer JWT,
  loads `User`, sets `request.user`).
- `src/auth/guards/roles.guard.ts`: `RolesGuard` (checks `ROLES_KEY`
  metadata against `request.user.role`).
- `src/auth/decorators/auth.decorator.ts`: `@Auth(...roles)` and `ROLES_KEY`.
- `src/auth/decorators/current-user.decorator.ts`: `@CurrentUser()`.
- `src/auth/types/authenticated-request.ts`: typed request carrying `user`.
- `src/auth/auth.controller.ts`: add `GET /auth/me`.
- `src/auth/auth.module.ts`: mark `@Global()`, provide and export
  `JwtAuthGuard` and `RolesGuard` (alongside `JwtModule`).

## Error codes (`error-catalog.ts`)
- Add `TOKEN_EXPIRED` and `TOKEN_INVALID`.
- Reuse existing `UNAUTHORIZED` (missing/non-Bearer header) and `FORBIDDEN`
  (insufficient role).

## Users service (`users.service.ts`)
- `findById(id: string): Promise<User | null>`: queries `usersRepository.findOneBy({ id })`.
  `passwordHash` stays excluded (`select: false` on the entity).

## `JwtAuthGuard` (`src/auth/guards/jwt-auth.guard.ts`)
1. Reads `request.headers.authorization`.
2. Extracts the token: expects two whitespace-separated parts where the
   first matches `/^Bearer$/i` and the second is non-empty. Otherwise throws
   `new AuthenticationException('UNAUTHORIZED')`.
3. Calls `await this.jwtService.verifyAsync<{ sub?: unknown }>(token)`.
   - Notice: this `try/catch` is not formatting an HTTP response; it
     translates `@nestjs/jwt`'s raw verification error into a project
     exception for `AllExceptionsFilter`:
     - `err instanceof TokenExpiredError` (from `@nestjs/jwt`) ->
       `throw new AuthenticationException('TOKEN_EXPIRED')`.
     - Any other error ->
       `throw new AuthenticationException('TOKEN_INVALID')`.
4. Checks `typeof payload?.sub === 'string' && payload.sub.length > 0`;
   otherwise throws `new AuthenticationException('TOKEN_INVALID')`.
5. Calls `await this.usersService.findById(payload.sub)`. If `null`, throws
   `new AuthenticationException('TOKEN_INVALID')`.
6. Assigns `request.user = user` and returns `true`.

## `RolesGuard` (`src/auth/guards/roles.guard.ts`)
1. Reads `ROLES_KEY` (`UserRole[] | undefined`) with
   `this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [context.getHandler(), context.getClass()])`.
2. If no roles are set or the array is empty, returns `true`.
3. Reads `request.user`. If missing, throws
   `new AuthenticationException('UNAUTHORIZED')`.
4. If `!requiredRoles.includes(request.user.role)`, throws
   `new AuthorizationException('FORBIDDEN')`.
5. Returns `true`.

## Decorators (`src/auth/decorators/`)
- `@Auth(...roles: UserRole[])`:
  - When `roles.length === 0`: `applyDecorators(UseGuards(JwtAuthGuard))`.
  - When `roles.length > 0`:
    `applyDecorators(SetMetadata(ROLES_KEY, roles), UseGuards(JwtAuthGuard, RolesGuard))`.
  - Can be placed on an individual route handler or on a controller class.
  - Note: a method-level `@Auth()` overrides class-level `ROLES_KEY` only
    when it also sets `SetMetadata(ROLES_KEY, roles)` — therefore `@Auth`
    always sets `SetMetadata(ROLES_KEY, roles)` and applies
    `UseGuards(JwtAuthGuard, RolesGuard)`, so `@Auth()` on a method inside
    an `@Auth(UserRole.ADMIN)` controller predictably relaxes role
    filtering to any logged-in user.
- `@CurrentUser()`:
  - Created with `createParamDecorator`; returns `request.user` typed as
    `User`.
  - Remember `StandardSchemaValidationPipe` skips custom param decorators
    by default (`validateCustomDecorators: false`), so `@CurrentUser()` is
    untouched by request validation.

## Controller (`GET /auth/me`)
- Added to `AuthController`:
  - `@Get('me')`
  - `@Auth()`
  - `@SerializeOptions({ schema: userResponseSchema })`
  - `me(@CurrentUser() user: User): UserResponseDto { return user; }`
- No new DTO is needed: `UserResponseDto` (`src/users/dto/user.response.dto.ts`)
  strips `passwordHash`, `cpf` and `updatedAt`.

## Module registration (`AuthModule`)
- Decorate `AuthModule` with `@Global()` and export `JwtAuthGuard`,
  `RolesGuard` and `JwtModule` (plus `UsersModule` so `JwtAuthGuard`'s
  dependencies are always resolvable). Any feature controller can use
  `@Auth()` without importing `AuthModule` manually.

## Security notes
- Never log the `Authorization` header or the raw JWT string.
- `AllExceptionsFilter` already logs 401 and 403 at `warn` with only method,
  path, status and error code (`[UNAUTHORIZED]`, `[TOKEN_EXPIRED]`,
  `[TOKEN_INVALID]`, `[FORBIDDEN]`).

## Tests
- `users.service.spec.ts`: `findById` delegates to `findOneBy({ id })`.
- `jwt-auth.guard.spec.ts`: missing header (`UNAUTHORIZED`), non-Bearer
  header (`UNAUTHORIZED`), expired token (`TOKEN_EXPIRED`), invalid/tampered
  token (`TOKEN_INVALID`), payload without `sub` (`TOKEN_INVALID`), deleted
  user (`TOKEN_INVALID`), valid token attaches `request.user` and returns
  `true`.
- `roles.guard.spec.ts`: no roles required (`true`), matching role (`true`),
  non-matching role (`FORBIDDEN`).
- `auth.integration.spec.ts` (with real `ErrorsModule`,
  `SerializationModule`, `AuthModule`, mocked `UsersService`, and a
  throwaway admin-only route inside the spec):
  - `GET /auth/me` without header -> 401 `UNAUTHORIZED`
  - `GET /auth/me` with expired JWT -> 401 `TOKEN_EXPIRED`
  - `GET /auth/me` with tampered JWT -> 401 `TOKEN_INVALID`
  - `GET /auth/me` when user was deleted -> 401 `TOKEN_INVALID`
  - `GET /auth/me` with valid JWT -> 200 with exact `UserResponseDto` fields
  - Admin route (`@Auth(UserRole.ADMIN)`) with customer token -> 403
    `FORBIDDEN`; with admin token -> 200.
