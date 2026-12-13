# 003 Exception filter

## Goal
Every error the API returns has the same format, with pt-BR messages taken
from one constants file, and application code rarely needs `throw` or
`try/catch` to produce it.

## Scope
In:
- A global exception filter and the standard error response
- The error codes and pt-BR messages constants file
- One exception class for business-rule errors
- Conversion of validation errors, database errors, framework errors and
  unexpected errors

Out (later):
- Codes specific to a feature (login, token, roles): added by 004 and 005
- Request or correlation IDs, error monitoring services, other languages

## Response format
Always a list, even with one error (see docs/conventions.md):

{ "statusCode": 400, "errors": [ { "field": "email", "code": "EMAIL_INVALID", "message": "E-mail inválido." } ] }

`field` is the request field (nested paths like `address.street`), or
`null` when the error is not about a field.

## Requirements
1. Every error response follows the format above, whatever its origin.
2. `message` is pt-BR text. All pt-BR texts live in one constants file,
   keyed by `code`. The TypeScript types make it a compile error for a
   code to exist without a message. No pt-BR text appears anywhere else
   in the code (tests assert `code`, not text).
3. One global filter handles all exceptions. Controllers and services do
   not use `try/catch` to format errors.
4. Business-rule errors are thrown with project exceptions that all extend
   one base class, `EmilyConceitoException`. Each subclass fixes its HTTP
   status (validation 400, authentication 401, authorization 403, not
   found 404, conflict 409, internal 500). A service throws one of them
   only when a business rule fails.
5. Validation errors from Zod are converted to the standard format:
   one entry per issue, all issues reported at once, `field` from the
   issue path, `code` from the schema. If an issue has no known code, the
   entry uses `VALIDATION_ERROR`, never an English default message.
6. Database unique-constraint violations (MySQL error 1062) become a 409
   with the code of the affected field (`EMAIL_ALREADY_EXISTS`,
   `CPF_ALREADY_EXISTS`). The duplicated value is never included.
7. Other database errors become a 500 `INTERNAL_ERROR`.
8. Framework exceptions (unknown route, malformed JSON, unauthorized,
   forbidden, etc.) are converted to the standard format with the generic
   codes below.
9. Unexpected errors return a 500 `INTERNAL_ERROR` with a generic
   message. The response never contains a stack trace, SQL, file paths or
   internal messages.
10. Logging: unexpected errors (5xx) are logged with their stack. Client
    errors (4xx) are logged at most at a low level, without the request
    body. Logs never contain passwords, emails, CPFs, tokens or
    `DATABASE_URL`.
11. Startup errors (environment validation, database connection) are not
    API responses and stay out of this filter.
12. Unit tests cover each category: business error, validation (several
    issues at once), unique violation, other database error, framework
    exception, unexpected error, and no sensitive data in the response.
13. `docs/conventions.md` and the error constants rule are updated when
    the spec is done.

## Initial error codes
Features add their own codes to the same file in their specs.

| Code | Status | Message (pt-BR) |
|------|--------|-----------------|
| VALIDATION_ERROR | 400 | Valor inválido. |
| BAD_REQUEST | 400 | Requisição inválida. |
| UNAUTHORIZED | 401 | Autenticação necessária. |
| FORBIDDEN | 403 | Você não tem permissão para realizar esta ação. |
| NOT_FOUND | 404 | Recurso não encontrado. |
| CONFLICT | 409 | Conflito ao processar a requisição. |
| EMAIL_ALREADY_EXISTS | 409 | Este e-mail já está cadastrado. |
| CPF_ALREADY_EXISTS | 409 | Este CPF já está cadastrado. |
| INTERNAL_ERROR | 500 | Erro interno. Tente novamente mais tarde. |
