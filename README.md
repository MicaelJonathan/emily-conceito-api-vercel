# Emily Conceito API

Backend (NestJS API) of the Emily Conceito e-commerce, a private store.

> Status: early development.

## Stack
- NestJS
- MySQL with TypeORM
- Zod for validation
- JWT and bcrypt for authentication
- Docker Compose

The frontend (Next.js) lives in a separate project.

## Requirements
- Docker and Docker Compose

## Environment variables
Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.

```bash
cp .env.example .env
```

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | yes | Port the API listens on (also used for the Docker port mapping). |
| `DATABASE_URL` | yes | MySQL connection string: `mysql://user:password@host:port/database`. URL-encode special characters in the password. |
| `DATABASE_SSL` | no | `true` (default) or `false`. Uses TLS for the database connection; set `false` only if the database does not support TLS. |

The app validates these variables at startup and does not start if one is
missing or invalid. There is no database service in Docker Compose: the
app connects to an external MySQL database (separate databases for
development and production, selected through `DATABASE_URL`).

## Running
```bash
docker compose up --build
```

The API is available at `http://localhost:<PORT>` (the port set in `.env`).
If the database is unreachable, the app fails at startup.

To run in the background, use `docker compose up -d`, and stop with
`docker compose down`.

## Authentication

`GET /auth/me` requires a Bearer JWT and returns the authenticated user's
public profile.

## Migrations
With the `backend` container running:

```bash
# Run pending migrations
docker compose exec backend npm run migration:run

# Revert the last executed migration
docker compose exec backend npm run migration:revert

# Generate a new migration from entity changes
docker compose exec backend npm run migration:generate -- src/database/migrations/<Name>
```

## Tests
```bash
docker compose exec backend npm test
```

## Notes
- Dependencies are installed with `legacy-peer-deps=true` (see `.npmrc`)
  because of an npm bug with peer dependencies.

## Documentation
Project conventions and technical notes are in the [`docs/`](docs/) folder.