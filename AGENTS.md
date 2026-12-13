# Emily Conceito API

E-commerce backend (NestJS) for a private store, Emily Conceito.
The frontend (Next.js) is a separate project and out of scope here.

## Stack
NestJS · MySQL + TypeORM · Zod · JWT + bcrypt · Docker Compose

## Always
- Never print, log or ask for secrets (`.env` values, passwords, tokens).
- Code, comments, names, commits and docs in English. User-facing text
  returned by the API in Brazilian Portuguese (pt-BR).
- Run everything through Docker Compose
  (`docker compose exec backend <command>`), never directly on the host.
- Never commit `.env`.
- Ask before adding a dependency or editing `Dockerfile` or
  `docker-compose.yml`.
- If a business rule is unclear, ask instead of assuming.
- This NestJS version is newer than what you know and the project is ESM.
  See docs/nestjs.md before writing Nest code.
- When a change affects setup, commands, environment variables, Docker
  services or the stack, update `README.md` in the same task and tell
  me. See docs/readme-maintenance.md.
- The agent may generate migrations, but never runs `migration:run` or
  `migration:revert` and never touches the database.

## Docs
Read the ones that match the task before coding:
- docs/conventions.md: language rules, error messages, exception filter
- docs/environment.md: Docker, commands, npm
- docs/validation.md: Zod for env variables and requests
- docs/readme-maintenance.md: when and how to update the README
- docs/database.md: MySQL, TypeORM, migrations
- docs/authentication.md: JWT, bcrypt
- docs/nestjs.md: Nest and ESM notes, first-party packages
- docs/specs/: one folder per feature. Read the spec for the current task
  (see docs/specs/README.md)