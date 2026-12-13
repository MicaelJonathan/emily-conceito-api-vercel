# Authentication (JWT + bcrypt)

- Login returns a signed JWT. Protected routes validate it with a guard.
- Passwords are hashed with bcrypt before being saved. Never store, log or
  return a plain-text password.
- Never include the password hash in API responses (exclude it from
  entities and DTOs that leave the API).
- The JWT secret and expiration come from environment variables, never
  hardcoded. Keep them listed in `.env.example`.
- Packages: `@nestjs/jwt` for tokens and `bcryptjs` for hashing. The
  first-party `@nestjs/authentication` was reviewed and not used: it is a
  larger framework (sessions, MFA, OIDC) with scrypt and a guard that
  protects every route by default.

## Protected routes

- Routes are public by default. Apply `@Auth()` to a handler or controller
  to require a valid Bearer JWT.
- Use `@Auth(UserRole.ADMIN)` or `@Auth(...roles)` to restrict access to
  one or more roles. The authenticated user's current role is loaded from
  the database for each request.
- Use `@CurrentUser()` on a handler parameter to access the authenticated
  `User`.
- `GET /auth/me` uses `@Auth()` and returns the public user fields:
  `id`, `name`, `email`, `role` and `createdAt`. It never returns
  `passwordHash`, `cpf` or `updatedAt`.

Authentication and authorization errors use the standard error response;
their pt-BR messages are defined in
[`src/common/errors/error-catalog.ts`](../src/common/errors/error-catalog.ts):

| Code | Meaning |
|------|---------|
| `UNAUTHORIZED` | The Authorization header is missing or is not a Bearer token. |
| `TOKEN_EXPIRED` | The JWT signature is valid, but the token has expired. |
| `TOKEN_INVALID` | The JWT is malformed, invalid, not active, or its user no longer exists. |
| `FORBIDDEN` | The authenticated user's role is not allowed for the route. |