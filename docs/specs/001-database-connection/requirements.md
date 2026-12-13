# 001 Database connection

## Goal
The API connects to the managed MySQL instance through TypeORM, with all
configuration validated when the app starts.

## Environments
- Development: TiDB Cloud (MySQL-compatible). It requires TLS.
- Production: the MySQL database of Hostinger Cloud Startup. TLS support
  is not confirmed yet.

## Scope
In:
- Environment variables and their Zod schema
- TypeORM connection to the managed MySQL

Out (later specs):
- Entities and migrations (002)
- Health endpoint

## Prerequisites (done outside the code)
- Development: the TiDB Cloud cluster and database exist, and the
  connection string is in `.env`.
- Production (before deploy, outside this spec): confirm how the API will
  reach the Hostinger database (local or remote connection) and whether
  it supports TLS.

## Requirements
1. The app needs `PORT` and `DATABASE_URL`, and accepts the optional
   `DATABASE_SSL`.
2. `DATABASE_URL` is a single connection string in the format
   `mysql://user:password@host:port/database`. The schema checks that it
   is a valid URL with the `mysql` protocol.
3. If a variable is missing or invalid, the app does not start and the
   error names the variable (in English, for developers). The error
   never prints the value of `DATABASE_URL`.
4. Code reads configuration only through the validated config, never
   through `process.env` directly. `DATABASE_URL` is never logged.
5. `.env.example` lists every variable with placeholder values, and notes
   that special characters in the password must be URL-encoded. `.env` is
   git-ignored and never committed.
6. The app connects to MySQL with TypeORM using the `url` option, with
   `autoLoadEntities: true` and `synchronize: false`. When `DATABASE_SSL`
   is `true`, the connection uses TLS (`minVersion: 'TLSv1.2'`, with
   certificate validation on).
7. The connection works from inside the Docker Compose container. There is
   no database service in `docker-compose.yml`.
8. If the database is unreachable at startup, the app fails with a clear
   error instead of running without a database.
9. Development and production use separate databases, selected only
   through `DATABASE_URL`.
10. `DATABASE_SSL` accepts only `true` or `false` and defaults to `true`.
    Set it to `false` only for a database that does not support TLS.