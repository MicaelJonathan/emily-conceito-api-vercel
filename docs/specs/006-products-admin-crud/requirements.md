# 006 Products model, Cloudinary image upload, and admin CRUD

## Goal
Allow store administrators to upload product images to Cloudinary, manage
product categories, and create, update, activate, and soft-delete products
with their variants (color, size, SKU, prices in cents, stock), ordered
Cloudinary image URLs, fiscal metadata, and shipping dimensions.

## Scope
In:
- `CLOUDINARY_URL` environment variable in `.env.example` and Zod startup
  validation (`src/config/env.schema.ts`)
- Cloudinary image upload endpoint (`POST /uploads/images`) restricted to
  `admin`, returning the hosted Cloudinary HTTPS URL and `publicId`
- `Category` entity (`categories` table) and CRUD endpoints
  (`GET /categories`, `POST /categories`, `PATCH /categories/:id`,
  `DELETE /categories/:id`)
- `Product`, `ProductVariant`, and `ProductImage` entities (`products`,
  `product_variants`, `product_images`, and `product_categories` join table)
  plus TypeORM migration
- Admin product write endpoints:
  - `POST /products` (create product with categories, Cloudinary images,
    and variants)
  - `PATCH /products/:id` (unified update for all product fields, status,
    categories, images, and variants)
  - `DELETE /products/:id` (soft delete to `inactive`)
- Validation rules for uploaded images, Cloudinary URL restriction on
  product images, monetary values in cents, stock, unique SKU and slug,
  existing categories, and activation requirements (fiscal + shipping fields)
- OpenAPI / Swagger documentation for all upload, category, and admin
  product endpoints

Out (later):
- Public catalog listing, filtering, search, and detail endpoints, plus
  admin read endpoints (spec 007)
- Automatic Cloudinary asset deletion / garbage collection of unused images
- Orders, inventory reservation, and atomic stock decrement during checkout
- NF-e emission integration

## Endpoints
Each endpoint follows the project DTO rules (docs/conventions.md, "DTOs")
and exposes OpenAPI metadata via `@nestjs/swagger`.

### Image uploads (Cloudinary)
- `POST /uploads/images`: `@Auth(UserRole.ADMIN)`. Multipart body with a
  single `file` field (`multipart/form-data`). Returns `201` with
  `UploadImageResponseDto` (`{ url, publicId }`).

### Categories
- `GET /categories`: public. Returns `200` with `CategoryListResponseDto`
  (`CategoryResponseDto[]` ordered by `name` ascending).
- `POST /categories`: `@Auth(UserRole.ADMIN)`. Body: `CreateCategoryRequestDto`.
  Returns `201` with `CategoryResponseDto`.
- `PATCH /categories/:id`: `@Auth(UserRole.ADMIN)`. Params: `UuidParamDto`.
  Body: `UpdateCategoryRequestDto`. Returns `200` with `CategoryResponseDto`.
- `DELETE /categories/:id`: `@Auth(UserRole.ADMIN)`. Params: `UuidParamDto`.
  Returns `204` with no body.

### Products (admin write)
- `POST /products`: `@Auth(UserRole.ADMIN)`. Body: `CreateProductRequestDto`.
  Returns `201` with `AdminProductResponseDto`.
- `PATCH /products/:id`: `@Auth(UserRole.ADMIN)`. Params: `UuidParamDto`.
  Body: `UpdateProductRequestDto`. Returns `200` with `AdminProductResponseDto`.
- `DELETE /products/:id`: `@Auth(UserRole.ADMIN)`. Params: `UuidParamDto`.
  Returns `204` with no body.

## Requirements

### Cloudinary configuration and image upload (`POST /uploads/images`)
1. `CLOUDINARY_URL` is validated at startup in `src/config/env.schema.ts`
   and documented in `.env.example` using the standard Cloudinary URI format
   (`cloudinary://<api_key>:<api_secret>@<cloud_name>`). Startup fails with
   a clear English error if missing or malformed, without echoing the value.
2. `CLOUDINARY_URL` and its API secret are never logged or returned in any
   API response.
3. Only authenticated `admin` users can call `POST /uploads/images`.
   Missing/invalid token returns `401`; non-admin user returns `403`.
4. `POST /uploads/images` accepts a single image file in the `file`
   multipart field:
   - Missing file returns `400` `IMAGE_FILE_REQUIRED` (`field: "file"`).
   - Allowed formats: JPEG (`image/jpeg`), PNG (`image/png`), and WebP
     (`image/webp`), verified by both MIME type and file signature (magic
     bytes). Any other file returns `400` `IMAGE_TYPE_INVALID`
     (`field: "file"`).
   - Maximum size: 5 MB (`5 * 1024 * 1024` bytes). Larger files return
     `400` `IMAGE_TOO_LARGE` (`field: "file"`).
5. Valid images are uploaded via the official `cloudinary` SDK into the
   `emily-conceito/products` folder and return `201` with
   `{ url, publicId }`, where `url` is Cloudinary's HTTPS `secure_url`.
   Upstream upload failures return `500` `IMAGE_UPLOAD_FAILED` without
   exposing credentials.

### Categories
6. Categories have `id` (UUID), `name` (2–100 chars), `slug` (unique,
   2–120 chars, lowercase kebab-case), `createdAt`, and `updatedAt`.
7. Only authenticated `admin` users can create, update, or delete
   categories. Missing/invalid token returns `401`; non-admin user returns
   `403`.
8. `GET /categories` is public and returns all categories ordered by `name`.
9. If `slug` is omitted on `POST /categories`, it is generated from `name`
   (e.g. `Vestidos Midi` -> `vestidos-midi`). If the resulting or provided
   slug already exists, return `409` `CATEGORY_SLUG_ALREADY_EXISTS`.
10. `PATCH /categories/:id` updates `name` and/or `slug`. Missing category
    returns `404` `CATEGORY_NOT_FOUND`.
11. `DELETE /categories/:id` deletes the category if it is not linked to
    any product. Missing category returns `404` `CATEGORY_NOT_FOUND`; if
    linked to at least one product, return `409` `CATEGORY_IN_USE`.

### Product model and creation (`POST /products`)
12. Only authenticated `admin` users can call `POST /products`,
    `PATCH /products/:id`, and `DELETE /products/:id`. Missing/invalid
    token returns `401`; non-admin user returns `403`.
13. Required fields on creation:
    - `name` (2–160 chars)
    - `description` (1–10000 chars, Markdown supported)
    - `brand` (1–120 chars, e.g. `"Sephora"`, `"O Boticário"`, `"Jequiti"`)
    - `categoryIds` (array with at least 1 valid UUID, deduplicated)
    - `images` (array with at least 1 valid HTTPS URL belonging to the
      configured Cloudinary account `https://res.cloudinary.com/<cloud_name>/...`;
      `images[0]` is always the primary image, order preserved via 0-based
      `position`)
    - `variants` (array with at least 1 variant)
14. Product endpoints never receive binary image files; they only accept
    and store Cloudinary image URLs. If any URL in `images` is not a valid
    URL, return `400` `URL_INVALID`; if it is a valid URL but does not
    belong to the configured Cloudinary cloud
    (`https://res.cloudinary.com/<cloud_name>/...`), return `400`
    `IMAGE_URL_NOT_ALLOWED`.
15. Each variant requires:
    - `sku` (1–64 chars, globally unique across all variants)
    - `color` (1–60 chars)
    - `size` (1–40 chars)
    - `price` (integer >= 0, stored and transferred in cents)
    - `stock` (integer >= 0)
    Optional variant fields:
    - `compareAtPrice` (integer >= 0, in cents; when provided and non-null,
      must be strictly greater than `price`)
    - `costPrice` (integer >= 0, in cents; visible in admin responses only)
16. `status` is an enum (`draft`, `active`, `inactive`). On `POST /products`,
    if omitted it defaults to `draft`.
17. If `slug` is omitted on `POST /products`, it is generated from `name`
    (e.g. `Vestido Midi` -> `vestido-midi`). If the slug already exists,
    always return `409` `PRODUCT_SLUG_ALREADY_EXISTS` and save nothing.
18. All `categoryIds` must exist in `categories`. If one or more IDs do not
    exist, return `404` `CATEGORY_NOT_FOUND` (with `field: "categoryIds"`)
    and save nothing.
19. If any variant `sku` already exists in the database or is duplicated
    within the same request payload, return `409` `SKU_ALREADY_EXISTS` and
    save nothing.
20. Unknown fields in request payloads are stripped by the global
    validation pipe (preventing injection of `id`, `createdAt`, etc.).

### Fiscal, shipping, and activation rules
21. Fiscal fields on `Product` (all nullable in `draft`/`inactive`):
    - `ncm`: exactly 8 numeric digits (`^\d{8}$`)
    - `origin`: SEFAZ merchandise origin code (`'0'` through `'8'`)
    - `unit`: commercial unit enum (`UN`, `PC`, `PAR`, `KIT`, `CX`, `ML`, `G`)
    - `cfop` (optional even when `active`): 4 numeric digits (`^\d{4}$`)
    - `cest` (optional even when `active`): 7 numeric digits (`^\d{7}$`)
22. Shipping fields on `Product` (all nullable in `draft`/`inactive`,
    stored in fixed integer units):
    - `weight`: integer > 0 (grams)
    - `height`: integer > 0 (centimeters)
    - `width`: integer > 0 (centimeters)
    - `length`: integer > 0 (centimeters)
23. When creating or updating a product whose resulting `status` is
    `active`:
    - `ncm`, `origin`, `unit`, `weight`, `height`, `width`, and `length`
      must all be present (non-null).
    - If any are missing, return `400` listing **all** missing fields at
      once (never only the first).
24. When creating a product without fiscal or shipping fields and without
    specifying `status: active`, the product is saved normally as `draft`.

### Unified product update (`PATCH /products/:id`)
25. `PATCH /products/:id` is the single admin endpoint to modify any field
    of an existing product (scalar fields, `status`, fiscal fields,
    shipping fields, `categoryIds`, `images`, and `variants`).
26. Missing product returns `404` `PRODUCT_NOT_FOUND`.
27. Nullable fiscal/shipping fields may be cleared with `null` as long as
    the resulting product `status` is not `active`.
28. When `categoryIds` is provided, it replaces the product's category
    links (must have >= 1 existing category, otherwise `400` or `404`).
29. When `images` is provided, it replaces the product's ordered image list
    (must have >= 1 valid Cloudinary URL; index `0` becomes the primary
    image).
30. When `variants` is provided, it synchronizes the product's variants
    (must have >= 1 variant):
    - Items with an `id` belonging to this product update that variant.
    - Items without `id` create a new variant.
    - Existing variants omitted from the array are removed.
    - If an `id` does not belong to this product, return `404`
      `VARIANT_NOT_FOUND`.
31. The entire `POST /products` and `PATCH /products/:id` operation runs
    inside a single database transaction so partial writes never occur.

### Soft delete (`DELETE /products/:id`)
32. `DELETE /products/:id` sets the product's `status` to `inactive` and
    returns `204` without deleting the database row. If the product does
    not exist, return `404` `PRODUCT_NOT_FOUND`.

### Validation, errors, Swagger, and quality
33. All validation errors report every invalid field in a single `400`
    response using the standard `ErrorResponse` format and `error-catalog.ts`
    codes. No pt-BR text appears outside `error-catalog.ts`.
34. All monetary values (`price`, `compareAtPrice`, `costPrice`) are stored
    as unsigned integers in cents (never float/double).
35. Every endpoint has Swagger documentation (`@ApiTags`, `@ApiOperation`,
    `@ApiBearerAuth('access-token')` when protected, `@ApiConsumes` +
    binary file body for image upload, response schemas, and
    `@ApiErrorResponses`).
36. Unit and integration tests cover `CLOUDINARY_URL` env validation,
    `POST /uploads/images` (valid JPEG/PNG/WebP, missing file, invalid file
    type/magic bytes, > 5 MB file, Cloudinary error, `401`/`403`), category
    CRUD, product creation (draft, active, auto-slug, non-Cloudinary URL
    rejection, missing fiscal/shipping on active, invalid price/stock,
    duplicate SKU/slug, invalid categoryId, unknown field stripping),
    unified `PATCH /products/:id`, soft delete, and auth/role guards.
37. Permanent docs and `README.md` are updated when the spec is done.

## New error codes

| Code | Status | Message (pt-BR) |
|------|--------|-----------------|
| IMAGE_FILE_REQUIRED | 400 | Envie uma imagem para fazer upload. |
| IMAGE_TYPE_INVALID | 400 | Formato de imagem inválido. Use JPEG, PNG ou WebP. |
| IMAGE_TOO_LARGE | 400 | A imagem deve ter no máximo 5 MB. |
| IMAGE_UPLOAD_FAILED | 500 | Não foi possível enviar a imagem. Tente novamente. |
| IMAGE_URL_NOT_ALLOWED | 400 | A URL da imagem deve pertencer ao Cloudinary configurado. |
| CATEGORY_NOT_FOUND | 404 | Categoria não encontrada. |
| CATEGORY_SLUG_ALREADY_EXISTS | 409 | Já existe uma categoria com este slug. |
| CATEGORY_IN_USE | 409 | Não é possível excluir uma categoria vinculada a produtos. |
| PRODUCT_NOT_FOUND | 404 | Produto não encontrado. |
| PRODUCT_SLUG_ALREADY_EXISTS | 409 | Já existe um produto com este slug. |
| SKU_ALREADY_EXISTS | 409 | Já existe uma variante com este SKU. |
| VARIANT_NOT_FOUND | 404 | Variante não encontrada. |
| SLUG_INVALID | 400 | Slug inválido. Use apenas letras minúsculas, números e hífens. |
| URL_INVALID | 400 | URL inválida. |
| PRICE_INVALID | 400 | O preço deve ser um número inteiro maior ou igual a zero (em centavos). |
| COMPARE_AT_PRICE_INVALID | 400 | O preço original deve ser maior que o preço de venda. |
| STOCK_INVALID | 400 | O estoque deve ser um número inteiro maior ou igual a zero. |
| NCM_INVALID | 400 | O NCM deve conter exatamente 8 dígitos numéricos. |
| ORIGIN_INVALID | 400 | Origem da mercadoria inválida. |
| UNIT_INVALID | 400 | Unidade comercial inválida. |
| CFOP_INVALID | 400 | O CFOP deve conter exatamente 4 dígitos numéricos. |
| CEST_INVALID | 400 | O CEST deve conter exatamente 7 dígitos numéricos. |
| SHIPPING_DIMENSION_INVALID | 400 | O valor de frete deve ser um número inteiro positivo. |
| PRODUCT_ACTIVATION_FIELD_REQUIRED | 400 | Campo obrigatório para ativar o produto. |
| ARRAY_MIN_ONE | 400 | Informe ao menos um item. |
| UUID_INVALID | 400 | Identificador inválido. |
