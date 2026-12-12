# Environment (Docker)

- Run the app only through Docker Compose, never directly on the host.
- Run backend commands inside the container:
  `docker compose exec backend <command>`

## Commands
- Start: `docker compose up -d`
- Logs: `docker compose logs -f backend`
- Tests: `docker compose exec backend npm test`
- Install a dependency: `docker compose exec backend npm install <pkg>`

## Rules
- This project needs `legacy-peer-deps=true` (set in `.npmrc`) because of
  an npm bug with peer dependencies. Do not remove `.npmrc`.
- Never commit `.env`. Keep `.env.example` updated with every new variable.
- Ask before editing `Dockerfile` or `docker-compose.yml`.
- Every new environment variable goes in the Zod env schema
  (see docs/validation.md) and in `.env.example`.