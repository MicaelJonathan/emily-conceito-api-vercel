# 005 Token validation and guards

## Goal
Protected endpoints require a valid Bearer JWT, distinguish missing, expired
and invalid tokens through the global exception filter, and can restrict
access by user role with a single decorator.

## Scope
In:
- `@Auth(...roles)` decorator (authentication + optional role check) and
  `@CurrentUser()` parameter decorator
- `JwtAuthGuard` and `RolesGuard`
- `GET /auth/me` returning the authenticated user (`UserResponseDto`)
- Error codes for expired and invalid tokens

Out (later):
- Refresh tokens, token revocation/blacklist, rate limiting, OAuth/MFA

## Endpoints
Each endpoint follows the project DTO rules (docs/conventions.md, "DTOs").
- `GET /auth/me`: protected with `@Auth()`. No request body or query DTO.
  Returns 200 with `UserResponseDto`
  (`{ id, name, email, role, createdAt }`).

## Requirements
### Decorator and guards
1. Routes are public unless decorated with `@Auth()` (on the handler or on
   the controller class).
2. `@Auth()` with no arguments allows any authenticated user (`customer` or
   `admin`).
3. `@Auth(UserRole.ADMIN)` (or multiple roles) allows only authenticated
   users whose current `role` is in the list; an authenticated user with a
   different role receives 403 `FORBIDDEN`.
4. `AuthModule` is global and exports the guards, so `@Auth()` works on any
   controller in any module without extra module imports.

### Token verification and user loading
5. The token is read from the `Authorization: Bearer <token>` header
   (case-insensitive `Bearer` scheme).
6. If the `Authorization` header is missing, empty or does not use the
   `Bearer <token>` format, the guard throws 401 `UNAUTHORIZED`.
7. If the token signature is valid and all claims match except expiration,
   the guard throws 401 `TOKEN_EXPIRED`.
8. If the token is malformed, signed with another secret, missing a string
   `sub` claim, or not yet active, the guard throws 401 `TOKEN_INVALID`.
9. After verifying the token, the guard loads the user by `sub` from the
   database (without `password_hash`). If the user no longer exists, the
   guard throws 401 `TOKEN_INVALID`. Because the user is loaded on each
   request, account deletion and role changes take effect immediately.
10. The loaded `User` is attached to the request and exposed to handlers
    through `@CurrentUser()`.

### Current-user endpoint (`GET /auth/me`)
11. `GET /auth/me` uses `@Auth()`, `@CurrentUser()` and
    `@SerializeOptions({ schema: userResponseSchema })`, returning 200 with
    `UserResponseDto` (never `passwordHash`, `cpf` or `updatedAt`).

### Error handling and security
12. Guards never format responses themselves: they throw
    `AuthenticationException` (401) or `AuthorizationException` (403), and
    `AllExceptionsFilter` (spec 003) produces the standard response.
13. Tokens, `JWT_SECRET`, password hashes, emails and CPFs never appear in
    logs or error responses.
14. Unit and integration tests cover missing header, malformed header,
    expired token, invalid signature, deleted user, valid token (`200`),
    and role restriction (`403` vs `200`).
15. Permanent docs and `README.md` are updated when the spec is done.

## New error codes
(`UNAUTHORIZED` and `FORBIDDEN` already exist in `error-catalog.ts` from
spec 003.)

| Code | Status | Message (pt-BR) |
|------|--------|-----------------|
| TOKEN_EXPIRED | 401 | Sessão expirada. Faça login novamente. |
| TOKEN_INVALID | 401 | Token de autenticação inválido. |
