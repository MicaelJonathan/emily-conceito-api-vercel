# 006 Products model, Cloudinary image upload, and admin CRUD: tasks

Do them in order, one at a time. Tick each box when done.
Requirement numbers (R1, R2...) refer to requirements.md.

## Notes for the agent
- Prerequisite: spec 005 must be done before starting these tasks.
- Tasks 1 to 10 are yours. Stop after task 10 and tell the user.
- Task 11 is manual (add `CLOUDINARY_URL` to `.env`, run migration, and
  verify against the real database + Cloudinary), done by the user. Do
  task 12 only when asked.
- Never run `migration:run` or `migration:revert`, never touch the database,
  and never read or print secrets from `.env`.
- Run commands through Docker (`docker compose exec backend ...`, or
  `docker compose run --rm -T backend ...` if the container is stopped).
- No pt-BR text outside `error-catalog.ts`.
- Approved dependencies for this spec only: `cloudinary` and
  `@types/multer`. Do not add any other dependencies without asking.
- Every endpoint response must use a response DTO (docs/conventions.md) and
  Swagger decorators.
- If something in design.md does not work, stop and ask.

## Tasks

- [ ] **1. Install approved dependencies and configure `CLOUDINARY_URL`** (R1, R2)
  - Install `cloudinary` and `@types/multer` (devDependency) inside Docker.
  - Add `CLOUDINARY_URL` to `.env.example` and `src/config/env.schema.ts`
    (validating `cloudinary://` protocol, non-empty username, password, and
    hostname without echoing the received value).
  - Update `src/config/env.schema.spec.ts` to cover `CLOUDINARY_URL` (and
    ensure existing env test fixtures include a valid placeholder
    `CLOUDINARY_URL`).
  - Done when: `npm test -- src/config/env.schema.spec.ts` passes.

- [ ] **2. Error codes, unique constraints, and shared utilities** (R4, R5, R9, R14, R17–R19, R33)
  - Add all new error codes from requirements.md to
    `src/common/errors/error-catalog.ts`.
  - Register `UQ_categories_slug`, `UQ_products_slug`, and
    `UQ_product_variants_sku` in `src/common/errors/unique-constraints.ts`.
  - Create `src/common/utils/slugify.ts` (with unit tests in
    `slugify.spec.ts`) and `src/common/dto/uuid-param.request.dto.ts`.
  - Done when: unit tests pass.

- [ ] **3. Cloudinary uploads module (`POST /uploads/images`)** (R1–R5, R33, R35)
  - Create `src/uploads/cloudinary.service.ts` (parsing `CLOUDINARY_URL`
    from `ConfigService`, `isAllowedImageUrl`, and `uploadProductImage`
    with MIME + magic-byte + size validation).
  - Create `src/uploads/interceptors/image-upload.interceptor.ts`,
    `src/uploads/dto/upload-image.response.dto.ts`,
    `src/uploads/swagger/` (`upload-image-response.schema.ts`,
    `uploads-api-docs.ts`), `src/uploads/uploads.controller.ts`, and
    `src/uploads/uploads.module.ts`.
  - Register `UploadsModule` in `src/app.module.ts`.
  - Write unit tests in `src/uploads/cloudinary.service.spec.ts`.
  - Done when: build and unit tests pass.

- [ ] **4. Entities and TypeORM registration** (R6, R13, R15, R16, R21, R22, R34)
  - Create `Category` entity in `src/categories/entities/category.entity.ts`.
  - Create enums (`ProductStatus`, `ProductOrigin`, `ProductUnit`) in
    `src/products/enums/`.
  - Create `Product`, `ProductVariant`, and `ProductImage` entities in
    `src/products/entities/` using `Relation<T>` wrappers and explicit
    snake_case column names and `@Unique(...)` names.
  - Register all four entities in `src/database/entities.ts`.
  - Done when: `npx tsc --noEmit` and `npm run build` succeed.

- [ ] **5. Generate database migration** (R6, R13, R21, R22, R34)
  - Generate the migration with
    `docker compose exec backend npm run migration:generate -- src/database/migrations/CreateCategoriesAndProducts`.
  - Review the generated migration SQL (tables, foreign keys, `ON DELETE CASCADE`,
    unique constraints, unsigned integer columns for cents and dimensions).
  - Do NOT run `migration:run`.
  - Done when: the migration file is generated and verified cleanly.

- [ ] **6. Categories module (DTOs, service, controller, Swagger)** (R6–R11, R33, R35)
  - Create request/response DTOs in `src/categories/dto/`.
  - Create Swagger response schema and decorators in `src/categories/swagger/`.
  - Implement `CategoriesService`, `CategoriesController`, and
    `CategoriesModule` (`GET /categories`, `POST /categories`,
    `PATCH /categories/:id`, `DELETE /categories/:id`).
  - Register `CategoriesModule` in `src/app.module.ts`.
  - Write unit tests in `src/categories/categories.service.spec.ts`.
  - Done when: build and unit tests pass.

- [ ] **7. Product request/response DTOs and Swagger metadata** (R13–R17, R20–R22, R25, R33–R35)
  - Create `product-variant.request.dto.ts`, `create-product.request.dto.ts`,
    `update-product.request.dto.ts`, and `admin-product.response.dto.ts` in
    `src/products/dto/`.
  - Create `product-response.schema.ts` and `products-api-docs.ts` in
    `src/products/swagger/`.
  - Done when: `npx tsc --noEmit` passes.

- [ ] **8. `ProductsService` (create, unified update, soft delete)** (R13–R32, R34)
  - Implement `ProductsService` with transactional `create`, unified
    `update`, and `softDelete`, including `assertAllowedImageUrls`
    (enforcing `https://res.cloudinary.com/<cloud_name>/...`),
    `collectActivationErrors` (reporting all missing fiscal/shipping fields
    at once), and `assertUniqueSkusInPayload`.
  - Write unit tests in `src/products/products.service.spec.ts`.
  - Done when: unit tests pass.

- [ ] **9. `ProductsController` and `ProductsModule`** (R12, R25, R32, R35)
  - Implement `ProductsController` (`POST /products`, `PATCH /products/:id`,
    `DELETE /products/:id`) with `@Auth(UserRole.ADMIN)`,
    `@SerializeOptions({ schema: adminProductResponseSchema })`, and Swagger
    decorators.
  - Create `ProductsModule` (importing `CategoriesModule` and
    `UploadsModule`) and register it in `src/app.module.ts`.
  - Done when: `npm run build` succeeds.

- [ ] **10. Integration tests and full verification** (R1–R36)
  - Create `src/uploads/uploads.integration.spec.ts`,
    `src/categories/categories.integration.spec.ts`, and
    `src/products/products.integration.spec.ts` covering all acceptance
    criteria, Cloudinary upload validation, Cloudinary URL restriction,
    auth/role guards, validation error aggregation, unknown field stripping,
    activation rules, unified PATCH, and soft delete.
  - Run `npx tsc --noEmit`, `npm run build`, `npm test`, and `npm run lint`
    inside Docker.
  - Done when: all checks pass. Then stop and inform the user.

- [ ] **11. Configure `.env`, run migration, and check against real DB + Cloudinary** (manual, by the user)
  - Add your real `CLOUDINARY_URL` to `.env`.
  - Run `docker compose exec backend npm run migration:run`.
  - Verify Swagger UI (`/api` when `SWAGGER_ENABLED=true`) lists Uploads,
    Categories, and Products endpoints with request/response schemas and
    multipart file picker.
  - Test uploading an image via `POST /uploads/images`, creating a
    category, creating a draft product with the returned Cloudinary URL
    (without shipping), updating it via `PATCH /products/:id` to add
    fiscal/shipping data and set `status: active`, and soft-deleting it via
    `DELETE /products/:id`.
  - Done when: all responses match the standard format and status codes.

- [ ] **12. Wrap up** (R37)
  - Update `README.md` with `CLOUDINARY_URL`, `cloudinary` in the stack,
    and Uploads, Categories, and Products admin endpoints (following
    `docs/readme-maintenance.md`).
  - Update `docs/conventions.md` logging rule to also mention
    `CLOUDINARY_URL`.
  - Update `docs/specs/README.md`: set 006 to `done`.
  - Done when: the files are updated.
