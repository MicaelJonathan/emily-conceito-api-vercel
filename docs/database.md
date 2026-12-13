# Database (MySQL + TypeORM)

- MySQL, accessed through TypeORM (`@nestjs/typeorm`, driver `mysql2`).
- Register entities through `TypeOrmModule.forFeature()` in each module
  and use `autoLoadEntities: true`; do not rely on glob paths for entities.
- This project is ESM: in entity relations, type the property with
  TypeORM's `Relation<T>` wrapper to avoid circular import problems.
- Schema changes go through migrations. Never enable `synchronize`
  outside quick local experiments, and never edit an existing migration.
- Inside Docker Compose, the database host is the MySQL service name
  from `docker-compose.yml`, never `localhost`.
- Credentials come from environment variables, never hardcoded.
- The connection uses a single `DATABASE_URL` variable (TypeORM `url`
  option). Never log it, because it contains the password.
- TLS is controlled by `DATABASE_SSL` (default `true`). The development
  database (TiDB Cloud) requires it. Never disable certificate validation
  (`rejectUnauthorized: false`).