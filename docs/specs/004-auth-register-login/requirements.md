# 004 Register and login

## Goal
A customer can create an account and log in. Login returns a JWT access
token.

## Scope
In:
- `POST /auth/register` and `POST /auth/login`
- JWT issuing, bcrypt hashing, CPF validation
- `JWT_SECRET` and `JWT_EXPIRES_IN` environment variables
- The error codes of these endpoints

Out (later):
- Token validation endpoint and guards (005)
- Refresh tokens, logout, password reset, email verification, rate
  limiting, creation of admin accounts

## Endpoints
Each endpoint has a request DTO and a response DTO (docs/conventions.md,
"DTOs").
- `POST /auth/register`: request `RegisterRequestDto` (`name`, `email`,
  `cpf`, `password`). Returns 201 with `UserResponseDto`
  (`{ id, name, email, role, createdAt }`).
- `POST /auth/login`: request `LoginRequestDto` (`email`, `password`).
  Returns 200 with `LoginResponseDto` (`{ accessToken }`).

## Requirements
### Registration
1. Validation reports all problems at once (format in docs/conventions.md):
   - `name`: trimmed, 2 to 120 characters (`NAME_INVALID`).
   - `email`: trimmed, lowercased, valid, up to 255 characters
     (`EMAIL_INVALID`).
   - `cpf`: accepts digits or `000.000.000-00`; normalized to 11 digits;
     check digits must be valid and the digits cannot all be the same
     (`CPF_INVALID`).
   - A missing field gives `FIELD_REQUIRED`.
2. Password: at least 8 characters (`PASSWORD_TOO_SHORT`), with at least one
   letter and one number (`PASSWORD_REQUIRES_LETTER_AND_NUMBER`), and at
   most 72 bytes (`PASSWORD_TOO_LONG`, the bcrypt limit). No uppercase or
   special-character rule.
3. If the email and/or the CPF is already registered, the response is a 409
   listing every conflicting field (`EMAIL_ALREADY_EXISTS`,
   `CPF_ALREADY_EXISTS`). The database unique constraints stay as the safety
   net for simultaneous requests (spec 003).
4. The password is stored only as a bcrypt hash (cost 11) in
   `password_hash`. A plain password or a hash is never logged or returned.
5. `role` is always `customer`. A `role` in the body is ignored.
6. `email` is saved lowercase and `cpf` as 11 digits.
7. The response is the `UserResponseDto` (no password hash, no CPF) and no
   token. Fields outside the DTO are never sent, even if the service
   returns the full entity.

### Login
8. The email is trimmed and lowercased like in registration. Password rules
   are not checked at login, only that both fields are present
   (`FIELD_REQUIRED`).
9. Unknown email and wrong password return the same 401
   `INVALID_CREDENTIALS`, and take about the same time (a bcrypt check
   against a dummy hash runs when the email does not exist).
10. Success returns 200 with `LoginResponseDto` (`{ accessToken }`).

### JWT
11. The token is signed with `JWT_SECRET` and expires after
    `JWT_EXPIRES_IN` (default `1h`). Its payload has only `sub` (the user
    id) besides the standard `iat` and `exp`.
12. `JWT_SECRET` is required with at least 32 characters. `JWT_EXPIRES_IN`
    is a number plus `s`, `m`, `h` or `d`. Both are validated at startup
    (spec 001) and listed in `.env.example`. The secret is never logged.

### General
13. Errors use the format of spec 003 with the codes below.
14. Passwords, hashes, tokens, emails and CPFs never appear in logs.
15. Unit and integration tests cover the cases in design.md.
16. Docs and README are updated when the spec is done.
17. Request and response bodies are defined only by DTOs: request DTOs are
    validated by the global pipe and response DTOs are applied by the
    global serializer interceptor (`SerializationModule`), which every
    later endpoint reuses.

## New error codes
| Code | Status | Message (pt-BR) |
|------|--------|-----------------|
| FIELD_REQUIRED | 400 | Campo obrigatório. |
| NAME_INVALID | 400 | O nome deve ter entre 2 e 120 caracteres. |
| EMAIL_INVALID | 400 | E-mail inválido. |
| CPF_INVALID | 400 | CPF inválido. |
| PASSWORD_TOO_SHORT | 400 | A senha deve ter pelo menos 8 caracteres. |
| PASSWORD_TOO_LONG | 400 | A senha deve ter no máximo 72 caracteres. |
| PASSWORD_REQUIRES_LETTER_AND_NUMBER | 400 | A senha deve conter letras e números. |
| INVALID_CREDENTIALS | 401 | E-mail ou senha incorretos. |