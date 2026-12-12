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
- Ask before choosing the JWT and bcrypt packages. Check Nest's
  first-party authentication docs first.