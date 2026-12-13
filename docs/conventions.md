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
- All pt-BR texts live in one constants file, keyed by `code`, and the
  filter fills `message` from it. Never write the same text twice, and
  never hardcode messages in controllers, services or schemas.
- When several things are wrong at once (for example an invalid email and
  a short password), the response lists all of them.