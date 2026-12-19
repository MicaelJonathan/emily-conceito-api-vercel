# 007 Products catalog and read queries: tasks

Do them in order, one at a time. Tick each box when done.
Requirement numbers (R1, R2...) refer to requirements.md.

## Notes for the agent
- Prerequisite: spec 006 must be done before starting these tasks.
- Tasks 1 to 6 are yours. Stop after task 6 and tell the user.
- Task 7 is manual (real database), done by the user. Do task 8 only when
  asked.
- Never touch the database, never read or print secrets from `.env`.
- Run commands through Docker (`docker compose exec backend ...`, or
  `docker compose run --rm -T backend ...` if the container is stopped).
- No pt-BR text outside `error-catalog.ts`.
- Do not add dependencies.
- Every endpoint response must use a response DTO (docs/conventions.md) and
  Swagger decorators.
- If something in design.md does not work, stop and ask.

## Tasks

- [x] **1. Error codes and shared pagination DTO** (R2, R4, R11)
  - Add `PAGINATION_PAGE_INVALID`, `PAGINATION_LIMIT_INVALID`, and
    `PRODUCT_STATUS_INVALID` to `src/common/errors/error-catalog.ts`.
  - Create `src/common/dto/pagination-meta.response.dto.ts`.
  - Done when: `npx tsc --noEmit` passes.

- [x] **2. Query, param, and response DTOs** (R2–R4, R6, R9, R11, R12, R14)
  - Create `src/products/dto/product-slug-param.request.dto.ts`.
  - Create `src/products/dto/list-public-products.query.dto.ts` and
    `src/products/dto/list-admin-products.query.dto.ts`.
  - Create `src/products/dto/public-product.response.dto.ts` (stripping
    `costPrice`) and add `paginatedAdminProductsResponseSchema` to
    `src/products/dto/admin-product.response.dto.ts`.
  - Done when: `npx tsc --noEmit` passes.

- [x] **3. Swagger schemas and decorators for catalog and admin read routes** (R15)
  - Extend `src/products/swagger/product-response.schema.ts` with public
    product and paginated response OpenAPI schemas.
  - Extend `src/products/swagger/products-api-docs.ts` with decorators for
    `GET /products`, `GET /products/slug/:slug`, `GET /products/:id`,
    `GET /admin/products`, and `GET /admin/products/:id` (including query
    and path parameter docs and `@ApiBearerAuth('access-token')` for admin
    routes).
  - Done when: `npx tsc --noEmit` passes.

- [x] **4. Read methods in `ProductsService`** (R1–R7, R11–R13)
  - Add `listPublic`, `findPublicById`, `findPublicBySlug`, `listAdmin`,
    and `findAdminById` to `src/products/products.service.ts` using the
    two-step paginated query and `images` ordering by `position ASC`.
  - Extend `src/products/products.service.spec.ts` to cover all new query
    methods and edge cases.
  - Done when: unit tests pass.

- [x] **5. Public routes in `ProductsController` and `AdminProductsController`** (R1, R6, R8–R10, R15)
  - Add `GET /products`, `GET /products/slug/:slug` (declared before
    `:id`), and `GET /products/:id` to `src/products/products.controller.ts`
    with `PublicProductResponseDto` serialization and Swagger decorators.
  - Create `src/products/admin-products.controller.ts` (`GET /admin/products`
    and `GET /admin/products/:id`) with `@Auth(UserRole.ADMIN)`,
    `AdminProductResponseDto` serialization, and Swagger decorators.
  - Register `AdminProductsController` in `src/products/products.module.ts`.
  - Done when: `npm run build` succeeds.

- [x] **6. Integration tests and full verification** (R1–R16)
  - Create `src/products/products.catalog.integration.spec.ts` covering
    public pagination, category/search filters, hiding `draft`/`inactive`,
    stripping `costPrice`, `:id` vs `slug/:slug`, admin read routes with
    `costPrice` and all statuses, and `401`/`403` guards.
  - Run `npx tsc --noEmit`, `npm run build`, `npm test`, and `npm run lint`
    inside Docker.
  - Done when: all checks pass. Then stop and inform the user.

- [x] **7. Check against the development database** (manual, by the user)
  - Verify Swagger UI (`/api` when `SWAGGER_ENABLED=true`) documents all
    public catalog and admin read endpoints with filters, pagination, and
    schemas.
  - Test `GET /products` (only `active`, without `costPrice`, with `page`,
    `limit`, `categoryId`, `categorySlug`, `search`), `GET /products/:id`,
    `GET /products/slug/:slug`, and `GET /admin/products` /
    `GET /admin/products/:id` with an admin token.
  - Done when: all responses match the standard format and status codes.

- [x] **8. Wrap up** (R17)
  - Update `README.md` with public catalog and admin read product
    endpoints (following `docs/readme-maintenance.md`).
  - Update `docs/specs/README.md`: set 007 to `done`.
  - Done when: the files are updated.
