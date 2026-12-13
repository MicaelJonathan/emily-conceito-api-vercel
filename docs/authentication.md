# Authentication (JWT + bcrypt)

- Login returns a signed JWT. Protected routes validate it with a guard.
- Passwords are hashed with bcrypt before being saved. Never store, log or
  return a plain-text password.
- Never include the password hash in API responses (exclude it from
  entities and DTOs that leave the API).
- The JWT secret and expiration come from environment variables, never
  hardcoded. Keep them listed in `.env.example`.
- Auth error messages (invalid credentials, expired token, etc.) live in
  the errors file, in pt-BR.
- Packages: `@nestjs/jwt` for tokens and `bcryptjs` for hashing. The
  first-party `@nestjs/authentication` was reviewed and not used: it is a
  larger framework (sessions, MFA, OIDC) with scrypt and a guard that
  protects every route by default.