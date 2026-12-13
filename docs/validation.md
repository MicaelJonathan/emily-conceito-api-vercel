# Validation (Zod)

Zod is the only validation library. Do not use `class-validator`.

## Environment variables
- All environment variables are validated with a Zod schema in a single
  file, at application startup. If one is missing or invalid, the app
  must fail to start with a clear message.
- Read configuration only through the validated config. Never read
  `process.env` directly elsewhere in the code (the only exception is
  `src/database/data-source.ts`, which runs outside Nest DI for the TypeORM
  CLI and passes `process.env` directly to `validateEnv`).
- Every new variable must be added to the schema and to `.env.example`.

## Requests (body, params, query)
- Define a Zod schema for every input and validate it with Nest's
  Standard Schema support (`StandardSchemaValidationPipe`).
- Keep each schema next to the module that uses it, and infer the
  TypeScript type from it (`z.infer`) instead of writing the type twice.

## Error messages
- Request schemas report error codes, not text (for example
  `EMAIL_INVALID`). The exception filter turns them into the pt-BR
  `message` from the errors file (see docs/conventions.md).
- Validation reports all invalid fields at once, not only the first.
- Messages for environment validation are for developers: English, and
  they are not part of the API error format.