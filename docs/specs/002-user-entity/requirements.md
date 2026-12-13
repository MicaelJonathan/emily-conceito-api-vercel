# 002 User entity

## Goal
A `users` table exists in the database, created by a migration, with a
TypeORM entity that represents it.

## Scope
In:
- The `User` entity and a `UsersModule` that only registers it
- Migration scripts and the first migration

Out (later specs):
- bcrypt hashing, registration and login endpoints, DTOs, CPF
  validation (004)
- Role-based access (005)

## Fields
Entity properties are camelCase English; database columns are snake_case.

| Column | Type | Rules |
|--------|------|-------|
| id | UUID (char 36) | primary key, generated |
| name | varchar(120) | required |
| email | varchar(255) | required, unique |
| password_hash | varchar(255) | required, never returned by default |
| role | enum `customer`, `admin` | required, default `customer` |
| cpf | char(11) | required, unique, digits only |
| created_at | datetime | set automatically |
| updated_at | datetime | updated automatically |

## Requirements
1. The `User` entity maps the `users` table with the fields above.
2. `email` and `cpf` have unique constraints in the database.
3. `password_hash` is excluded from queries by default (TypeORM
   `select: false`). Code that needs it must ask for it explicitly. A
   plain-text password is never stored.
4. `role` accepts only the listed values and defaults to `customer`.
5. `email` is always saved in lowercase and `cpf` as 11 digits. The code
   that writes users guarantees it (see 004). Reason: the development
   database (TiDB) and the production one (MySQL) may compare text
   differently, so we normalize before saving.
6. `UsersModule` registers the entity with `TypeOrmModule.forFeature()`
   and is imported by `AppModule`. It has no controllers or endpoints.
7. There are npm scripts to generate, run and revert migrations, run
   inside the container, using the same `DATABASE_URL` and TLS settings
   as the app.
8. The first migration creates `users` and can be reverted cleanly.
9. `synchronize` stays off. Schema changes happen only through migrations.
10. The migration runs successfully against the development database.
11. `email` and `cpf` are never written to logs.
12. `id` is UUID.
13. Table name is `users`.
14. Roles: only `customer` and `admin`.