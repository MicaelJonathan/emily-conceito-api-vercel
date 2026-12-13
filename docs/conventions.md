# Conventions

## Language
- Code, comments, variable and file names, commit messages, docs: English.
- User-facing text returned by the API (error messages, etc.): pt-BR.
- Logs and startup errors (for developers): English. They are not API
  responses and do not follow the pt-BR rule.

## Error messages
- Errors returned by the API are in pt-BR. All code stays in English.
- The API uses an exception filter. Every error response has the same
  format: a list, even when there is only one error.

  ```json
  {
    "statusCode": 400,
    "errors": [
      { "field": "email", "code": "EMAIL_INVALID", "message": "E-mail inválido." }
    ]
  }
  ```

- `code` is a stable English identifier (the client relies on it).
  `message` is the pt-BR text. `field` is the request field, or `null`
  when the error is not about a field.
- All pt-BR texts live in one constants file (`src/common/errors/error-catalog.ts`,
  in `ERROR_MESSAGES`), keyed by `code` (`ErrorCode`), and the global
  `AllExceptionsFilter` fills `message` from it. Never write pt-BR text
  anywhere else in the codebase (tests assert `code`, not pt-BR text), and
  never hardcode messages in controllers, services or schemas.
- Zod request schemas set custom errors with `errorCode('...')` from
  `src/common/errors/error-catalog.ts`. Unmapped Zod issues fall back to
  `VALIDATION_ERROR`.
- When several things are wrong at once (for example an invalid email and
  a short password), the response lists all of them.

## Throwing and logging errors
- Global error handling (`AllExceptionsFilter` and
  `StandardSchemaValidationPipe`) is registered in `ErrorsModule`
  (`src/common/errors/errors.module.ts`). Never use `try/catch` in
  controllers or services just to format errors.
- Throw business-rule errors using the project subclasses of
  `EmilyConceitoException` in `src/common/errors/exceptions/`:
  `ValidationException` (400), `AuthenticationException` (401),
  `AuthorizationException` (403), `ResourceNotFoundException` (404),
  `ResourceConflictException` (409) and `InternalException` (500). Pass an
  `ErrorCode` (and optional `field`), e.g.
  `throw new ResourceConflictException('EMAIL_ALREADY_EXISTS', 'email')`.
  Do not throw Nest's built-in `HttpException` subclasses from business logic.
- Logs never contain passwords, emails, CPFs, tokens, request bodies, query
  strings, SQL queries/parameters or `DATABASE_URL`.