# Conventions

## Language
- Code, comments, variable and file names, commit messages, docs: English.
- User-facing text returned by the API (error messages, etc.): pt-BR.
- Logs and startup errors (for developers): English. They are not API
  responses and do not follow the pt-BR rule.

## DTOs (requests and responses)
Every endpoint has a request DTO for its input and a response DTO for its
output. DTOs are Zod schemas (no classes, no `class-validator` or
`class-transformer`); the TypeScript type is inferred with `z.infer`.

- Location: `src/<module>/dto/`. A response DTO shared by several modules
  lives in the module that owns the resource (for example
  `src/users/dto/user.response.dto.ts`).
- Files and names:
  - `<name>.request.dto.ts` exports `<name>RequestSchema` and the type
    `<Name>RequestDto` (for example `registerRequestSchema` and
    `RegisterRequestDto`).
  - `<name>.response.dto.ts` exports `<name>ResponseSchema` and the type
    `<Name>ResponseDto` (for example `userResponseSchema` and
    `UserResponseDto`).
- Requests: body, query and params each use a request DTO, applied with
  `@Body({ schema })`, `@Query({ schema })` or `@Param({ schema })`. The
  global `StandardSchemaValidationPipe` validates them (see
  docs/validation.md). Unknown keys are stripped.
- Responses: every handler that returns a body declares its response DTO
  with `@SerializeOptions({ schema })`. The global
  `StandardSchemaSerializerInterceptor` (registered in
  `SerializationModule`) runs the schema on the returned value, so only
  the fields listed in the DTO reach the client. Services may return
  entities: the response DTO is the single place that decides what is
  public. Handlers type their return value with the response DTO type.
- Response DTOs never contain password hashes, CPFs or tokens, unless the
  token is the purpose of the endpoint (for example login).
- Responses with no body (204) need no response DTO.
- Error responses are not DTOs per endpoint: they always use the format
  below (`ErrorResponse` in `src/common/errors/error-response.ts`).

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
  strings, SQL queries/parameters, `DATABASE_URL` or `CLOUDINARY_URL`.