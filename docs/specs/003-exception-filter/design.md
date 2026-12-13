# 003 Exception filter: design

## Packages
None.

## Files
In `src/common/errors/`:
- `error-catalog.ts`: the only file with pt-BR texts.
- `error-response.ts`: types of the response body.
- `exceptions/`: one file per exception class (see below).
- `unique-constraints.ts`: maps database unique-constraint names to codes.
- `to-project-exception.ts`: converts any error into a project exception.
- `validation-exception.factory.ts`: turns Zod issues into a
  `ValidationException`.
- `all-exceptions.filter.ts`: the global filter.
- `errors.module.ts`: registers the filter and the validation pipe.
Changed: `src/app.module.ts` (imports `ErrorsModule`) and
`src/users/entities/user.entity.ts` (named unique constraints).

## Error catalog (`error-catalog.ts`)
- One object, `ERROR_MESSAGES`: each key is a code and each value is the
  pt-BR text.
- `ErrorCode` is the type of its keys (`keyof typeof ERROR_MESSAGES`), so a
  code cannot exist without a message.
- `errorCode(code: ErrorCode): string` is a helper for Zod schemas, so a
  typo in a code is a compile error.
- The status is not in the catalog: it comes from the exception class.
- Features add their codes to this file, in their own specs.

## Exceptions (`exceptions/`)
- `EmilyConceitoException` extends Nest's `HttpException`. It holds the
  status and `errors: { field: string | null, code: ErrorCode }[]`.
- Subclasses, all extending it, each with a fixed status:
  - `ValidationException` (400): takes a list of field errors.
  - `AuthenticationException` (401)
  - `AuthorizationException` (403)
  - `ResourceNotFoundException` (404)
  - `ResourceConflictException` (409)
  - `InternalException` (500)
- Except `ValidationException`, they take `(code, field?)`:
  `throw new ResourceConflictException('EMAIL_ALREADY_EXISTS', 'email')`.
- Names do not reuse Nest's own (`ConflictException`, `NotFoundException`,
  etc.), to avoid imports getting mixed up.
- A new kind of error is a new small subclass. Services throw these only
  when a business rule fails. No other `throw` or `try/catch` is needed to
  format errors.

## Validation
- `validationExceptionFactory(issues)` returns a `ValidationException`
  with one entry per Zod issue:
  - `field`: the issue path joined with `.` (path segments can be keys or
    objects with a `key`); `null` when the path is empty.
  - `code`: the issue message when it is a known `ErrorCode`; otherwise
    `VALIDATION_ERROR` (so a default English message never reaches the
    client).
- Schemas pass the code as the custom error of each rule (use the custom
  error option of the installed Zod version, with `errorCode('...')`).
- The pipe is `new StandardSchemaValidationPipe({ exceptionFactory })`.
  Because the factory is custom, it receives every issue.

## Converting errors (`to-project-exception.ts`)
A pure function that receives any error and returns an
`EmilyConceitoException`. The filter then has a single path to write the
response.

| Received | Returns |
|----------|---------|
| `EmilyConceitoException` | itself |
| Framework `HttpException` | by status: 400 `ValidationException` with `BAD_REQUEST`, 401 `AuthenticationException` `UNAUTHORIZED`, 403 `AuthorizationException` `FORBIDDEN`, 404 `ResourceNotFoundException` `NOT_FOUND`, 409 `ResourceConflictException` `CONFLICT`; other 4xx like 400; 5xx `InternalException` |
| `QueryFailedError`, MySQL errno 1062 | `ResourceConflictException` with the code from `unique-constraints.ts` (constraint name found inside the driver message) and the matching `field`; `CONFLICT` if no name matches |
| Other `QueryFailedError` | `InternalException` `INTERNAL_ERROR` |
| Anything else | `InternalException` `INTERNAL_ERROR` |

## Filter (`all-exceptions.filter.ts`)
- `@Catch()` with no arguments. It converts the error, logs it (below)
  and replies through `HttpAdapterHost` with
  `{ statusCode, errors: [{ field, code, message }] }`, where `message`
  always comes from `ERROR_MESSAGES[code]`.

## Unique constraints
- The filter can only tell which constraint failed by its name, so
  constraints are named explicitly: `UQ_<table>_<column>`.
- In `User`, replace `unique: true` on `email` and `cpf` with
  `@Unique('UQ_users_email', ['email'])` and
  `@Unique('UQ_users_cpf', ['cpf'])`.
- This needs a new migration (generated, reviewed and run like in 002).
  It is safe because the table is still empty.
- `unique-constraints.ts`:
  `{ UQ_users_email: { code: 'EMAIL_ALREADY_EXISTS', field: 'email' }, UQ_users_cpf: { code: 'CPF_ALREADY_EXISTS', field: 'cpf' } }`.
  Every new unique constraint in a later spec adds its entry here.

## Registration
`ErrorsModule` is global and provides `APP_FILTER` (the filter) and
`APP_PIPE` (the validation pipe). Registering them as providers, not in
`main.ts`, means integration tests built from `AppModule` behave like the
real app.

## Logging
- Uses Nest's `Logger`.
- 5xx: logged at `error` with the stack. For `QueryFailedError`, only the
  driver `code` and `errno` are logged, never the message, the query or
  the parameters (they can contain the user's email or CPF).
- 4xx: logged at `warn` with method, path (without the query string),
  status and codes. Never the body or the query string.
- Never log passwords, emails, CPFs, tokens or `DATABASE_URL`. TypeORM
  query logging stays off in the app.

## To verify
- The real database message for a duplicate key includes the constraint
  name (assumed: `... for key 'users.UQ_users_email'`). It is only
  checked for real in spec 004, with the register endpoint. Until then,
  unit tests use fake errors.
- If something here does not work, stop and ask.

## Tests
- `error-catalog.spec.ts`: every message is non-empty.
- `exceptions.spec.ts`: each subclass has the right status and errors.
- `validation-exception.factory.spec.ts`: several issues at once, nested
  paths, unknown code falls back to `VALIDATION_ERROR`.
- `to-project-exception.spec.ts`: one test per row of the table above.
- `all-exceptions.filter.spec.ts`: response body shape, no stack, SQL or
  internal message in a 500, and logs of a duplicate-key error without
  the duplicated value.
- Integration test with a throwaway controller defined inside the spec
  file (never added to `AppModule`): unknown route, invalid body with
  several errors, and a thrown project exception, all returning the
  standard format.