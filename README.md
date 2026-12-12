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

## Running
```bash
docker compose up --build
```

The API is available at http://localhost:3000.

To run in the background, use `docker compose up -d`, and stop with
`docker compose down`.

## Tests
```bash
docker compose exec backend npm test
```

## Notes
- Dependencies are installed with `legacy-peer-deps=true` (see `.npmrc`)
  because of an npm bug with peer dependencies.

## Documentation
Project conventions and technical notes are in the [`docs/`](docs/) folder.