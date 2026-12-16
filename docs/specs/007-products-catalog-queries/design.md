# 007 Products catalog and read queries: design

## Packages
None. Reuses TypeORM `QueryBuilder`, Zod, `@nestjs/swagger`, and the
`ProductsModule` created in spec 006.

## Files
- `src/common/errors/error-catalog.ts`: add `PAGINATION_PAGE_INVALID`,
  `PAGINATION_LIMIT_INVALID`, and `PRODUCT_STATUS_INVALID`.
- `src/common/dto/pagination-meta.response.dto.ts`:
  - `paginationMetaResponseSchema = z.object({ page, limit, total, totalPages })`
  - Shared across paginated responses.
- `src/products/dto/`:
  - `product-slug-param.request.dto.ts`:
    `z.object({ slug: z.string().regex(SLUG_REGEX, errorCode('SLUG_INVALID')) })`
  - `list-public-products.query.dto.ts`:
    - `page`: `z.coerce.number().int().min(1)` (default `1`, error
      `PAGINATION_PAGE_INVALID`)
    - `limit`: `z.coerce.number().int().min(1).max(100)` (default `20`,
      error `PAGINATION_LIMIT_INVALID`)
    - `categoryId`: `z.string().uuid(errorCode('UUID_INVALID')).optional()`
    - `categorySlug`: `z.string().regex(SLUG_REGEX, errorCode('SLUG_INVALID')).optional()`
    - `search`: `z.string().trim().min(1).max(160).optional()`
  - `list-admin-products.query.dto.ts`:
    - `page`, `limit`, `categoryId`, `search` (same rules as public)
    - `status`: `z.nativeEnum(ProductStatus, { error: errorCode('PRODUCT_STATUS_INVALID') }).optional()`
  - `public-product.response.dto.ts`:
    - `publicProductVariantResponseSchema`: same as
      `adminProductVariantResponseSchema` **without** `costPrice`.
    - `publicProductResponseSchema`: `id`, `name`, `slug`, `description`,
      `brand`, `status`, `ncm`, `origin`, `unit`, `cfop`, `cest`, `weight`,
      `height`, `width`, `length`, `categories`, `images`, `variants`
      (`publicProductVariantResponseSchema[]`), `createdAt`, `updatedAt`.
    - `paginatedPublicProductsResponseSchema`:
      `z.object({ items: z.array(publicProductResponseSchema), meta: paginationMetaResponseSchema })`.
  - `admin-product.response.dto.ts` (from spec 006):
    - Add `paginatedAdminProductsResponseSchema`:
      `z.object({ items: z.array(adminProductResponseSchema), meta: paginationMetaResponseSchema })`.
- `src/products/swagger/`:
  - `product-response.schema.ts`: add `publicProductResponseOpenApiSchema`,
    `paginationMetaOpenApiSchema`, `paginatedPublicProductsOpenApiSchema`,
    and `paginatedAdminProductsOpenApiSchema`.
  - `products-api-docs.ts`: add `@ApiListPublicProductsDocumentation()`,
    `@ApiGetPublicProductByIdDocumentation()`,
    `@ApiGetPublicProductBySlugDocumentation()`,
    `@ApiListAdminProductsDocumentation()`, and
    `@ApiGetAdminProductByIdDocumentation()`.
- `src/products/products.service.ts`: add read methods (see below).
- `src/products/products.controller.ts`: add public `GET` routes.
- `src/products/admin-products.controller.ts`: new controller mounted at
  `@Controller('admin/products')` with class-level `@Auth(UserRole.ADMIN)`
  and `@ApiTags('Admin Products')`.
- `src/products/products.module.ts`: register `AdminProductsController`.

## Query strategy (`ProductsService`)

### Avoiding pagination distortion with joins
In TypeORM/MySQL, joining `categories`, `images`, and `variants` directly
with `LIMIT`/`OFFSET` distorts row counts and skips items. Instead, use a
two-step query:
1. Build a `QueryBuilder` on `Product` (`p`) applying filters:
   - `status` (forced to `ProductStatus.ACTIVE` for public; optional for
     admin)
   - `categoryId`: `INNER JOIN p.categories c` with `c.id = :categoryId`
   - `categorySlug`: `INNER JOIN p.categories c` with `c.slug = :categorySlug`
   - `search`: `LOWER(p.name) LIKE :search` with `%${search.toLowerCase()}%`
     (escape `%` and `_` in user input so literal wildcards don't broaden
     matches)
   - Select distinct `p.id` and `p.createdAt`, ordered by `p.createdAt DESC`,
     paginated via `take(limit)` and `skip((page - 1) * limit)` alongside
     total distinct count (`getManyAndCount()` or separate `COUNT(DISTINCT p.id)`).
2. If the returned page IDs array is empty, return
   `{ items: [], meta: { page, limit, total, totalPages } }`.
3. Otherwise load full `Product` entities for those IDs with relations
   `categories`, `images`, and `variants`, sort `items` to preserve the
   page order from step 1, and sort each product's `images` by
   `position ASC`.

### Single-product lookups
- `findPublicById(id: string)`: loads product where
  `{ id, status: ProductStatus.ACTIVE }` with `categories`, `images`,
  `variants`. Throws `new ResourceNotFoundException('PRODUCT_NOT_FOUND')`
  if not found. Sorts `images` by `position ASC`.
- `findPublicBySlug(slug: string)`: loads product where
  `{ slug, status: ProductStatus.ACTIVE }` with `categories`, `images`,
  `variants`. Throws `new ResourceNotFoundException('PRODUCT_NOT_FOUND')`
  if not found. Sorts `images` by `position ASC`.
- `findAdminById(id: string)`: loads product where `{ id }` (any status)
  with `categories`, `images`, `variants`. Throws
  `new ResourceNotFoundException('PRODUCT_NOT_FOUND')` if not found. Sorts
  `images` by `position ASC`.

## Controller routing order
In `ProductsController` (`@Controller('products')`):
1. `@Get()` -> `listPublic(@Query({ schema: listPublicProductsQuerySchema }) query)`
2. `@Get('slug/:slug')` -> `getPublicBySlug(@Param({ schema: productSlugParamRequestSchema }) params)`
3. `@Get(':id')` -> `getPublicById(@Param({ schema: uuidParamRequestSchema }) params)`
4. Existing `@Post()`, `@Patch(':id')`, `@Delete(':id')` (from spec 006)

Declaring `@Get('slug/:slug')` before `@Get(':id')` guarantees Express
matches `/products/slug/<slug>` first instead of trying to parse `"slug"`
as a UUID.

In `AdminProductsController` (`@Controller('admin/products')`,
`@Auth(UserRole.ADMIN)`, `@ApiTags('Admin Products')`):
1. `@Get()` -> `listAdmin(@Query({ schema: listAdminProductsQuerySchema }) query)`
2. `@Get(':id')` -> `getAdminById(@Param({ schema: uuidParamRequestSchema }) params)`

## Serialization & security
- All public handlers use `@SerializeOptions({ schema: publicProductResponseSchema })`
  or `paginatedPublicProductsResponseSchema`, guaranteeing `costPrice` can
  never leak to public clients even though `ProductsService` returns full
  `Product` entities.
- All admin handlers use `@SerializeOptions({ schema: adminProductResponseSchema })`
  or `paginatedAdminProductsResponseSchema`, exposing `costPrice`.

## Tests
- Unit tests (`src/products/products.service.spec.ts`):
  - `listPublic` filters by `status = active`, applies `page`/`limit`,
    `categoryId`, `categorySlug`, `search`, computes `totalPages`, and
    orders `images` by `position ASC`.
  - `findPublicById` and `findPublicBySlug` return active products and
    throw `PRODUCT_NOT_FOUND` for missing/draft/inactive products.
  - `listAdmin` supports optional `status` filter and returns all statuses
    when omitted.
  - `findAdminById` returns `draft`/`inactive` products and throws
    `PRODUCT_NOT_FOUND` when missing.
- Integration tests (`src/products/products.catalog.integration.spec.ts`):
  - `GET /products`: returns only `active` products, respects `page` &
    `limit`, filters by `categoryId`/`categorySlug`/`search`, strips
    `costPrice`, rejects invalid `page`/`limit` with `400`.
  - `GET /products/slug/:slug` and `GET /products/:id`: `200` for active
    (without `costPrice`), `404` for draft/inactive/non-existent, `400` for
    invalid UUID/slug.
  - `GET /admin/products` and `GET /admin/products/:id`: `401` without
    token, `403` for customer token, `200` for admin token with `draft`/
    `inactive` visible and `costPrice` included.
