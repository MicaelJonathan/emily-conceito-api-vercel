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
- `SWAGGER_ENABLED` is an opt-in boolean; it defaults to `false` so the
  interactive API documentation is not exposed unless explicitly enabled.

## Requests (body, params, query)
- Every input is a request DTO: a Zod schema in
  `src/<module>/dto/<name>.request.dto.ts`, validated with Nest's
  Standard Schema support (`StandardSchemaValidationPipe`). Naming and
  layout are in docs/conventions.md ("DTOs").
- Infer the TypeScript type from the schema (`z.infer`) instead of writing
  the type twice.

## Responses
- Every response body is a response DTO: a Zod schema in
  `src/<module>/dto/<name>.response.dto.ts`, applied with
  `@SerializeOptions({ schema })` and run by the global
  `StandardSchemaSerializerInterceptor`. Fields not in the schema are
  stripped. See docs/conventions.md ("DTOs").

## Error messages
- Request schemas report error codes, not text (for example
  `EMAIL_INVALID`). The exception filter turns them into the pt-BR
  `message` from the errors file (see docs/conventions.md).
- Validation reports all invalid fields at once, not only the first.
- Messages for environment validation are for developers: English, and
  they are not part of the API error format.