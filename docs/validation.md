# Validation (Zod)

Zod is the only validation library. Do not use `class-validator`.

## Environment variables
- All environment variables are validated with a Zod schema in a single
  file, at application startup. If one is missing or invalid, the app
  must fail to start with a clear message.
- Read configuration only through the validated config. Never read
  `process.env` directly elsewhere in the code.
- Every new variable must be added to the schema and to `.env.example`.

## Requests (body, params, query)
- Define a Zod schema for every input and validate it with Nest's
  Standard Schema support (`StandardSchemaValidationPipe`).
- Keep each schema next to the module that uses it, and infer the
  TypeScript type from it (`z.infer`) instead of writing the type twice.

## Error messages
- Validation messages shown to users are pt-BR and come from the errors
  file (see docs/conventions.md), not written inline in the schemas.
- Validation failures go through the exception filter.
- Messages for environment validation are for developers: English.