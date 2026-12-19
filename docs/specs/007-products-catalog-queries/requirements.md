# 007 Products catalog and read queries

## Goal
Expose public storefront endpoints to list, filter, search, and inspect
active products (without leaking internal fields like `costPrice`), and
admin read endpoints to list and inspect products in any lifecycle status
(`draft`, `active`, `inactive`).

## Scope
In:
- Public product catalog endpoints:
  - `GET /products` (paginated list of `active` products with category
    filter and name search)
  - `GET /products/slug/:slug` (single `active` product by slug)
  - `GET /products/:id` (single `active` product by UUID)
- Admin product read endpoints:
  - `GET /admin/products` (paginated list of products in any status, with
    optional `status`, `categoryId`, and `search` filters)
  - `GET /admin/products/:id` (single product by UUID regardless of status,
    including `costPrice`)
- Dedicated `PublicProductResponseDto` that strips `costPrice` from variants
- OpenAPI / Swagger documentation for all public and admin read endpoints

Out (later):
- Price range sorting/filtering, color/size faceted filtering, full-text
  search engine
- Product reviews, ratings, or recommendations
- Caching / CDN headers

## Endpoints
Each endpoint follows the project DTO rules (docs/conventions.md, "DTOs")
and exposes OpenAPI metadata via `@nestjs/swagger`.

### Public catalog
- `GET /products`: public. Query: `ListPublicProductsQueryDto`. Returns
  `200` with `PaginatedPublicProductsResponseDto`.
- `GET /products/slug/:slug`: public. Params: `ProductSlugParamDto`.
  Returns `200` with `PublicProductResponseDto`.
- `GET /products/:id`: public. Params: `UuidParamDto`. Returns `200` with
  `PublicProductResponseDto`.

### Admin read
- `GET /admin/products`: `@Auth(UserRole.ADMIN)`. Query:
  `ListAdminProductsQueryDto`. Returns `200` with
  `PaginatedAdminProductsResponseDto`.
- `GET /admin/products/:id`: `@Auth(UserRole.ADMIN)`. Params:
  `UuidParamDto`. Returns `200` with `AdminProductResponseDto`.

## Requirements

### Public listing (`GET /products`)
1. `GET /products` is public and returns **only** products with
   `status = 'active'` (`draft` and `inactive` products never appear).
2. Pagination query parameters:
   - `page`: optional integer >= 1 (default `1`)
   - `limit`: optional integer between `1` and `100` (default `20`)
   - Invalid `page` or `limit` returns `400` with standard validation error
     format.
3. Optional filters:
   - `categoryId`: valid UUID — returns only active products linked to that
     category.
   - `categorySlug`: valid slug — returns only active products linked to
     the category with that slug.
   - `search`: trimmed string (1–160 chars) — case-insensitive partial
     match on product `name`.
4. Response shape:
   ```json
   {
     "items": [ /* PublicProductResponseDto[] */ ],
     "meta": {
       "page": 1,
       "limit": 20,
       "total": 42,
       "totalPages": 3
     }
   }
   ```
   When `total` is `0`, `items` is `[]` and `totalPages` is `0`.
5. Items are ordered by `createdAt` descending (newest first). Within each
   product, `images` are ordered by `position` ascending (`images[0]` is
   always the primary image).

### Public detail (`GET /products/:id` and `GET /products/slug/:slug`)
6. `GET /products/:id` and `GET /products/slug/:slug` are public and return
   the product with its `categories`, ordered `images`, and `variants`
   serialized via `PublicProductResponseDto`.
7. If the product does not exist **or** its status is `draft` or
   `inactive`, both endpoints return `404` `PRODUCT_NOT_FOUND`.
8. Route registration ensures `GET /products/slug/:slug` never collides
   with `GET /products/:id`.
9. `PublicProductResponseDto` never includes `costPrice` in any variant
   (enforced by the response Zod schema and global
   `StandardSchemaSerializerInterceptor`).

### Admin read (`GET /admin/products` and `GET /admin/products/:id`)
10. Both endpoints require `@Auth(UserRole.ADMIN)`. Missing/invalid token
    returns `401`; non-admin user returns `403`.
11. `GET /admin/products` supports pagination (`page`, `limit`) and
    optional filters:
    - `status`: `draft` | `active` | `inactive` (when omitted, returns all
      statuses)
    - `categoryId`: valid UUID
    - `search`: case-insensitive partial match on `name`
12. `GET /admin/products` returns `PaginatedAdminProductsResponseDto` and
    `GET /admin/products/:id` returns `AdminProductResponseDto` (including
    `costPrice` on variants and all fiscal/shipping fields).
13. `GET /admin/products/:id` returns `404` `PRODUCT_NOT_FOUND` only when
    no product exists with that `id` (it returns `draft` and `inactive`
    products normally).

### Validation, Swagger, and quality
14. Unknown query parameters are stripped by `StandardSchemaValidationPipe`.
15. Every endpoint has Swagger documentation (`@ApiTags`, `@ApiOperation`,
    `@ApiBearerAuth('access-token')` for admin routes, query/param metadata,
    response schemas, and `@ApiErrorResponses`).
16. Unit and integration tests cover public pagination, `categoryId` /
    `categorySlug` / `search` filters, hiding `draft` and `inactive` from
    public routes, stripping `costPrice` from public responses, route
    separation between `:id` and `slug/:slug`, admin listing/filtering/detail
    including `costPrice`, and `401`/`403` enforcement on `/admin/products`.
17. Permanent docs and `README.md` are updated when the spec is done.

## New error codes
(`PRODUCT_NOT_FOUND`, `UUID_INVALID`, `SLUG_INVALID`, `UNAUTHORIZED`,
`FORBIDDEN` already exist from specs 003–006.)

| Code | Status | Message (pt-BR) |
|------|--------|-----------------|
| PAGINATION_PAGE_INVALID | 400 | O número da página deve ser um inteiro maior ou igual a 1. |
| PAGINATION_LIMIT_INVALID | 400 | O limite por página deve ser um inteiro entre 1 e 100. |
| PRODUCT_STATUS_INVALID | 400 | Status de produto inválido. |
