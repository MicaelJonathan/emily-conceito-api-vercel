# 006 Products model, Cloudinary image upload, and admin CRUD: design

## Packages (user-approved)
- Runtime dependency: `cloudinary` (official Cloudinary Node SDK)
- Dev dependency: `@types/multer` (TypeScript types for `Express.Multer.File`
  used by `@nestjs/platform-express`'s `FileInterceptor`)
Install both inside Docker (`docker compose exec backend npm install cloudinary`
and `docker compose exec backend npm install -D @types/multer`).

## Environment variables
- `.env.example`:
  ```env
  # Cloudinary connection string: cloudinary://api_key:api_secret@cloud_name
  CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
  ```
- `src/config/env.schema.ts`:
  - Add `CLOUDINARY_URL` validated with `z.url({ protocol: /^cloudinary$/, ... })`
    plus a `.refine()` ensuring the parsed URL has non-empty `username`
    (API key), non-empty `password` (API secret), and non-empty `hostname`
    (cloud name).
  - Never include the received value in error messages (same security rule
    as `DATABASE_URL`).
  - Update `src/config/env.schema.spec.ts` to cover valid, missing, and
    malformed `CLOUDINARY_URL` values.

## Database schema & entities
All entities are registered in `src/database/entities.ts` (for TypeORM CLI)
and in their module's `TypeOrmModule.forFeature([...])`. Entity relations
use TypeORM's `Relation<T>` wrapper (ESM requirement in `docs/database.md`).

### `categories` (`src/categories/entities/category.entity.ts`)
- `@Entity('categories')`
- `@Unique('UQ_categories_slug', ['slug'])`
- Columns:
  - `id`: `@PrimaryGeneratedColumn('uuid', { name: 'id' })` (`string`)
  - `name`: `varchar(100)` (`name`)
  - `slug`: `varchar(120)` (`slug`)
  - `createdAt`: `@CreateDateColumn({ name: 'created_at' })`
  - `updatedAt`: `@UpdateDateColumn({ name: 'updated_at' })`

### `products` (`src/products/entities/product.entity.ts`)
- `@Entity('products')`
- `@Unique('UQ_products_slug', ['slug'])`
- Enums:
  - `ProductStatus` (`src/products/enums/product-status.enum.ts`):
    `DRAFT = 'draft'`, `ACTIVE = 'active'`, `INACTIVE = 'inactive'`
  - `ProductOrigin` (`src/products/enums/product-origin.enum.ts`):
    `'0'` through `'8'` (SEFAZ merchandise origin codes)
  - `ProductUnit` (`src/products/enums/product-unit.enum.ts`):
    `'UN'`, `'PC'`, `'PAR'`, `'KIT'`, `'CX'`, `'ML'`, `'G'`
- Columns:
  - `id`: `@PrimaryGeneratedColumn('uuid', { name: 'id' })`
  - `name`: `varchar(160)` (`name`)
  - `slug`: `varchar(180)` (`slug`)
  - `description`: `text` (`description`)
  - `brand`: `varchar(120)` (`brand`)
  - `status`: `enum(ProductStatus)`, default `ProductStatus.DRAFT` (`status`)
  - Fiscal (all `nullable: true`):
    - `ncm`: `char(8)` (`ncm`)
    - `origin`: `char(1)` (`origin`)
    - `unit`: `varchar(6)` (`unit`)
    - `cfop`: `char(4)` (`cfop`)
    - `cest`: `char(7)` (`cest`)
  - Shipping (all `int`, `unsigned: true`, `nullable: true`):
    - `weight`: `weight_grams` (grams)
    - `height`: `height_cm` (cm)
    - `width`: `width_cm` (cm)
    - `length`: `length_cm` (cm)
  - `createdAt`: `@CreateDateColumn({ name: 'created_at' })`
  - `updatedAt`: `@UpdateDateColumn({ name: 'updated_at' })`
- Relations:
  - `categories`: `@ManyToMany(() => Category)` with
    `@JoinTable({ name: 'product_categories', joinColumn: { name: 'product_id', referencedColumnName: 'id' }, inverseJoinColumn: { name: 'category_id', referencedColumnName: 'id' } })`
    (`Relation<Category[]>`)
  - `variants`: `@OneToMany(() => ProductVariant, (v) => v.product)`
    (`Relation<ProductVariant[]>`)
  - `images`: `@OneToMany(() => ProductImage, (img) => img.product)`
    (`Relation<ProductImage[]>`)

### `product_variants` (`src/products/entities/product-variant.entity.ts`)
- `@Entity('product_variants')`
- `@Unique('UQ_product_variants_sku', ['sku'])`
- Columns:
  - `id`: `@PrimaryGeneratedColumn('uuid', { name: 'id' })`
  - `productId`: `char(36)` (`product_id`)
  - `sku`: `varchar(64)` (`sku`)
  - `color`: `varchar(60)` (`color`)
  - `size`: `varchar(40)` (`size`)
  - `price`: `int` unsigned (`price`) — cents
  - `compareAtPrice`: `int` unsigned, `nullable: true` (`compare_at_price`) — cents
  - `costPrice`: `int` unsigned, `nullable: true` (`cost_price`) — cents
  - `stock`: `int` unsigned (`stock`)
  - `createdAt`: `@CreateDateColumn({ name: 'created_at' })`
  - `updatedAt`: `@UpdateDateColumn({ name: 'updated_at' })`
- Relation:
  - `product`: `@ManyToOne(() => Product, (p) => p.variants, { onDelete: 'CASCADE' })`
    with `@JoinColumn({ name: 'product_id' })` (`Relation<Product>`)

### `product_images` (`src/products/entities/product-image.entity.ts`)
- `@Entity('product_images')`
- Columns:
  - `id`: `@PrimaryGeneratedColumn('uuid', { name: 'id' })`
  - `productId`: `char(36)` (`product_id`)
  - `url`: `varchar(500)` (`url`)
  - `position`: `int` unsigned (`position`) — 0-based; `0` is primary
  - `createdAt`: `@CreateDateColumn({ name: 'created_at' })`
- Relation:
  - `product`: `@ManyToOne(() => Product, (p) => p.images, { onDelete: 'CASCADE' })`
    with `@JoinColumn({ name: 'product_id' })` (`Relation<Product>`)

### Unique constraint mapping (`src/common/errors/unique-constraints.ts`)
Add:
- `UQ_categories_slug`: `{ code: 'CATEGORY_SLUG_ALREADY_EXISTS', field: 'slug' }`
- `UQ_products_slug`: `{ code: 'PRODUCT_SLUG_ALREADY_EXISTS', field: 'slug' }`
- `UQ_product_variants_sku`: `{ code: 'SKU_ALREADY_EXISTS', field: 'variants' }`

### Migration
Generate a single TypeORM migration `CreateCategoriesAndProducts` via:
`docker compose exec backend npm run migration:generate -- src/database/migrations/CreateCategoriesAndProducts`
Review the generated SQL before the user runs `migration:run`.

## Shared utilities
- `src/common/utils/slugify.ts`:
  - `slugify(input: string): string` normalizes Unicode NFD, strips
    diacritics (`[\u0300-\u036f]`), lowercases, replaces non-alphanumeric
    runs with `-`, and trims leading/trailing hyphens.
  - `SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/`.
- `src/common/dto/uuid-param.request.dto.ts`:
  - `uuidParamRequestSchema = z.object({ id: z.string().uuid(errorCode('UUID_INVALID')) })`
  - Reusable for `:id` route parameters across modules.

## Modules & files

### Uploads module (`src/uploads/`)
- `uploads.module.ts`: provides and exports `CloudinaryService`, registers
  `UploadsController`.
- `cloudinary.service.ts`:
  - Injects `ConfigService<Env, true>` and reads `CLOUDINARY_URL` (never
    `process.env`).
  - Parses `new URL(cloudinaryUrl)` into `{ cloudName, apiKey, apiSecret }`
    (with `decodeURIComponent` on credentials) and configures `v2` from
    `cloudinary` with `{ cloud_name, api_key, api_secret, secure: true }`.
  - Exposes `getCloudName(): string` and `isAllowedImageUrl(url: string): boolean`:
    checks that `new URL(url)` has `protocol === 'https:'`,
    `hostname === 'res.cloudinary.com'`, and `pathname.startsWith(\`/\${cloudName}/\`)`.
  - `uploadProductImage(file: Express.Multer.File): Promise<UploadImageResponseDto>`:
    1. Validates presence (`IMAGE_FILE_REQUIRED`), `file.size <= 5 * 1024 * 1024`
       (`IMAGE_TOO_LARGE`), allowed MIME type (`image/jpeg`, `image/png`,
       `image/webp`), and matching magic bytes (`FF D8 FF` for JPEG,
       `89 50 4E 47 0D 0A 1A 0A` for PNG, `RIFF....WEBP` for WebP)
       (`IMAGE_TYPE_INVALID`).
    2. Uploads `file.buffer` via `cloudinary.uploader.upload_stream({ folder: 'emily-conceito/products', resource_type: 'image' })`.
    3. On SDK error, logs only a safe message (never `CLOUDINARY_URL` or
       `api_secret`) and throws `new InternalException('IMAGE_UPLOAD_FAILED')`.
    4. Returns `{ url: result.secure_url, publicId: result.public_id }`.
- `interceptors/image-upload.interceptor.ts`:
  - Uses `FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_SIZE_BYTES } })`
    (in-memory buffer, no temp disk writes) and translates Multer's
    `PayloadTooLargeException` (413) into
    `new ValidationException([{ field: 'file', code: 'IMAGE_TOO_LARGE' }])`
    so `AllExceptionsFilter` emits the exact `400 IMAGE_TOO_LARGE` payload
    on `field: 'file'`.
- `dto/upload-image.response.dto.ts`:
  - `uploadImageResponseSchema = z.object({ url: z.string(), publicId: z.string() })`
  - `UploadImageResponseDto`
- `swagger/`:
  - `upload-image-response.schema.ts`
  - `uploads-api-docs.ts`: `@ApiUploadProductImageDocumentation()` with
    `@ApiBearerAuth('access-token')`, `@ApiConsumes('multipart/form-data')`,
    `@ApiBody` binary `file` schema, `201` response schema, and
    `@ApiErrorResponses({ 400, 401, 403, 500 })`.
- `uploads.controller.ts`:
  - `@Controller('uploads')`, `@ApiTags('Uploads')`
  - `POST /uploads/images` (`@Auth(UserRole.ADMIN)`, `@HttpCode(HttpStatus.CREATED)`,
    `@UseInterceptors(ImageUploadInterceptor)`, `@ApiUploadProductImageDocumentation()`,
    `@SerializeOptions({ schema: uploadImageResponseSchema })`)

### Categories module (`src/categories/`)
- `categories.module.ts`: imports `TypeOrmModule.forFeature([Category])`,
  provides and exports `CategoriesService`, registers `CategoriesController`.
- `entities/category.entity.ts`
- `dto/`:
  - `create-category.request.dto.ts`: `{ name, slug? }`
  - `update-category.request.dto.ts`: `{ name?, slug? }`
  - `category.response.dto.ts`: `{ id, name, slug, createdAt, updatedAt }`
    and `categoryListResponseSchema = z.array(categoryResponseSchema)`
- `swagger/`:
  - `category-response.schema.ts`
  - `categories-api-docs.ts`
- `categories.service.ts`:
  - `findAll()`: returns categories ordered by `name ASC`.
  - `findByIds(ids: string[])`: helper used by `ProductsService` to validate
    and load all requested categories.
  - `create(dto)`: derives `slug = dto.slug ?? slugify(dto.name)`, checks
    non-empty slug (`SLUG_INVALID` if empty), inserts (relying on
    `UQ_categories_slug` -> `409`).
  - `update(id, dto)`: loads category (`404 CATEGORY_NOT_FOUND`), updates
    fields, saves.
  - `remove(id)`: loads category (`404 CATEGORY_NOT_FOUND`), checks if any
    row exists in `product_categories` for `category_id = id` (`409
    CATEGORY_IN_USE`), deletes category.
- `categories.controller.ts`:
  - `@Controller('categories')`, `@ApiTags('Categories')`
  - `GET /categories` (public)
  - `POST /categories` (`@Auth(UserRole.ADMIN)`, `201`)
  - `PATCH /categories/:id` (`@Auth(UserRole.ADMIN)`, `200`)
  - `DELETE /categories/:id` (`@Auth(UserRole.ADMIN)`, `204`)

### Products module (`src/products/`)
- `products.module.ts`: imports `TypeOrmModule.forFeature([Product, ProductVariant, ProductImage])`,
  `CategoriesModule`, and `UploadsModule` (for `CloudinaryService.isAllowedImageUrl`);
  registers `ProductsController`, provides and exports `ProductsService`.
- `enums/`: `product-status.enum.ts`, `product-origin.enum.ts`, `product-unit.enum.ts`
- `entities/`: `product.entity.ts`, `product-variant.entity.ts`, `product-image.entity.ts`
- `dto/`:
  - `product-variant.request.dto.ts`:
    - `createProductVariantSchema`: `sku`, `color`, `size`, `price`
      (`z.number().int().min(0)`), `compareAtPrice` (`z.number().int().min(0).nullable().optional()`),
      `costPrice` (`z.number().int().min(0).nullable().optional()`), `stock`
      (`z.number().int().min(0)`), plus `.superRefine()` checking
      `compareAtPrice > price` when `compareAtPrice != null` ->
      `COMPARE_AT_PRICE_INVALID` on `compareAtPrice`.
    - `upsertProductVariantSchema`: extends `createProductVariantSchema`
      with optional `id: z.string().uuid(errorCode('UUID_INVALID')).optional()`.
  - `create-product.request.dto.ts`:
    - `name`, `slug?`, `description`, `brand`, `status?` (default `draft`),
      `categoryIds` (min 1 UUID), `images` (min 1 valid HTTPS URL,
      `URL_INVALID`), `variants` (min 1 `createProductVariantSchema`),
      optional nullable fiscal fields (`ncm`, `origin`, `unit`, `cfop`,
      `cest`) and shipping fields (`weight`, `height`, `width`, `length`).
  - `update-product.request.dto.ts`:
    - All fields from create made optional; fiscal and shipping fields
      accept `null` to clear; `variants` uses `upsertProductVariantSchema`
      (min 1 when provided); `categoryIds` and `images` require min 1 when
      provided.
  - `admin-product.response.dto.ts`:
    - `adminProductVariantResponseSchema`: `id`, `sku`, `color`, `size`,
      `price`, `compareAtPrice`, `costPrice`, `stock`, `createdAt`, `updatedAt`.
    - `productImageResponseSchema`: `id`, `url`, `position`.
    - `productCategoryResponseSchema`: `id`, `name`, `slug`.
    - `adminProductResponseSchema`: `id`, `name`, `slug`, `description`,
      `brand`, `status`, `ncm`, `origin`, `unit`, `cfop`, `cest`, `weight`,
      `height`, `width`, `length`, `categories`, `images` (ordered by
      `position ASC`), `variants`, `createdAt`, `updatedAt`.
- `swagger/`:
  - `product-response.schema.ts`: OpenAPI schemas for `AdminProductResponse`,
    variants, images, and category summaries.
  - `products-api-docs.ts`: `@ApiCreateProductDocumentation()`,
    `@ApiUpdateProductDocumentation()`, `@ApiDeleteProductDocumentation()`.
- `products.service.ts`:
  - Image URL validator helper `assertAllowedImageUrls(images)`:
    validates every URL against `cloudinaryService.isAllowedImageUrl(url)`;
    collects an `ErrorDetail` with `field: 'images.<i>'` and
    `code: 'IMAGE_URL_NOT_ALLOWED'` for every rejected URL.
  - Activation validator helper `collectActivationErrors(candidate)`:
    checks all 7 required fields (`ncm`, `origin`, `unit`, `weight`,
    `height`, `width`, `length`). If `candidate.status === ProductStatus.ACTIVE`
    and any are `null`/`undefined`, returns an `ErrorDetail` with
    `code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED'` for every missing field.
  - Note: both `collectActivationErrors` and `assertAllowedImageUrls`
    accumulate into a single `ErrorDetail[]` and throw
    `new ValidationException(errors)` if non-empty, so all domain-level
    validation failures are returned together in one `400` response.
  - Duplicate-SKU payload check helper `assertUniqueSkusInPayload(variants)`:
    checks for duplicate SKUs within the request array and throws
    `new ResourceConflictException('SKU_ALREADY_EXISTS', 'variants')`.
  - `create(dto)`:
    1. Derive `slug = dto.slug ?? slugify(dto.name)`; validate non-empty.
    2. Collect and assert domain validation errors (Cloudinary URL host
       check + activation requirements).
    3. Validate `assertUniqueSkusInPayload(dto.variants)`.
    4. Deduplicate `categoryIds`, load from `CategoriesService.findByIds`;
       if `found.length !== uniqueIds.length`, throw
       `new ResourceNotFoundException('CATEGORY_NOT_FOUND', 'categoryIds')`.
    5. Run inside `dataSource.transaction(async (manager) => { ... })`:
       save `Product` (with `categories`), save `ProductImage[]` with
       `position = index`, save `ProductVariant[]`.
    6. Reload and return full product (with `categories`, `images` ordered
       by `position ASC`, `variants`).
  - `update(id, dto)`:
    1. Run inside `dataSource.transaction(async (manager) => { ... })`:
       load product with `categories`, `images`, `variants` (`404
       PRODUCT_NOT_FOUND` if missing).
    2. Merge scalar, fiscal, shipping, and `status` changes onto the entity.
    3. Collect and assert domain validation errors (activation requirements
       on merged state + Cloudinary URL host check if `dto.images` was
       provided).
    4. If `dto.categoryIds` is provided: deduplicate and load categories;
       if any missing -> `404 CATEGORY_NOT_FOUND` on `categoryIds`; replace
       `product.categories`.
    5. If `dto.images` is provided: delete existing `ProductImage` rows for
       `product.id` and insert the new ordered list (`position = index`).
    6. If `dto.variants` is provided:
       - `assertUniqueSkusInPayload(dto.variants)`.
       - Verify every provided `variant.id` belongs to `product.variants`
         (else `404 VARIANT_NOT_FOUND`).
       - Remove omitted existing variants first (so an SKU freed by a
         removed variant can be reused cleanly within the same update).
       - Update existing variants and insert new variants.
    7. Save product and return reloaded full product.
  - `softDelete(id)`:
    - Load product (`404 PRODUCT_NOT_FOUND`), set `status = ProductStatus.INACTIVE`,
      save.
- `products.controller.ts`:
  - `@Controller('products')`, `@ApiTags('Products')`
  - `POST /products` (`@Auth(UserRole.ADMIN)`, `201`, `@SerializeOptions({ schema: adminProductResponseSchema })`)
  - `PATCH /products/:id` (`@Auth(UserRole.ADMIN)`, `200`, `@SerializeOptions({ schema: adminProductResponseSchema })`)
  - `DELETE /products/:id` (`@Auth(UserRole.ADMIN)`, `204`)

### App module registration
Import `UploadsModule`, `CategoriesModule`, and `ProductsModule` in
`src/app.module.ts`.

## Security notes
- Never log `CLOUDINARY_URL`, `api_secret`, or raw uploaded file buffers.
- Validate both MIME type and magic bytes on uploaded images so spoofed
  `Content-Type` headers are rejected.

## Tests
- Unit tests:
  - `src/config/env.schema.spec.ts` (valid, missing, and malformed
    `CLOUDINARY_URL`)
  - `src/common/utils/slugify.spec.ts`
  - `src/uploads/cloudinary.service.spec.ts` (valid JPEG/PNG/WebP upload,
    missing file, invalid MIME/magic bytes, oversized file, Cloudinary SDK
    error -> `IMAGE_UPLOAD_FAILED`, `isAllowedImageUrl` checks)
  - `src/categories/categories.service.spec.ts`
  - `src/products/products.service.spec.ts` (draft creation, active creation,
    non-Cloudinary image URL rejected, missing fiscal/shipping fields
    collected together, duplicate SKU in payload, missing categoryIds -> 404,
    unified PATCH updates including variant sync and activation, soft
    delete -> `inactive`)
- Integration tests:
  - `src/uploads/uploads.integration.spec.ts` (`POST /uploads/images`:
    `201` with `{ url, publicId }`, `400` missing/invalid/oversized file,
    `401` without token, `403` for customer token, mocked Cloudinary SDK)
  - `src/categories/categories.integration.spec.ts` (public GET, admin-only
    POST/PATCH/DELETE, 401/403, 409 duplicate slug, 409 in-use delete)
  - `src/products/products.integration.spec.ts` (full validation pipeline
    with `ErrorsModule` + `SerializationModule` + `AuthModule`: 201 draft,
    201 active, 400 multiple invalid fields at once, 400 non-Cloudinary
    image URL, 400 negative price/stock, 400 invalid NCM/compareAtPrice,
    400 activating without fiscal/shipping, 409 duplicate slug/SKU,
    404 invalid categoryId, unknown fields stripped, 401/403 auth checks,
    PATCH updating shipping + activating, DELETE -> 204)
