import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';
import { ApiErrorResponses } from '../../common/swagger/decorators/api-error-responses.decorator.js';
import { ProductStatus } from '../enums/product-status.enum.js';
import {
  adminProductResponseOpenApiSchema,
  paginatedAdminProductsOpenApiSchema,
  paginatedPublicProductsOpenApiSchema,
  publicProductResponseOpenApiSchema,
} from './product-response.schema.js';

export function ApiCreateProductDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({
      summary: 'Create a product with categories, Cloudinary images, and variants.',
      description:
        'Defaults to status "draft". Fiscal (ncm, origin, unit) and shipping (weight, height, width, length) fields are optional in draft and required when status is "active". Monetary values are integers in cents.',
    }),
    ApiBearerAuth('access-token'),
    ApiResponse({
      status: 201,
      description: 'The product was created.',
      schema: adminProductResponseOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'The request body failed validation or activation requirements.',
      401: 'The access token is missing, invalid, or expired.',
      403: 'Only administrators can create products.',
      404: 'One or more categoryIds do not exist.',
      409: 'The product slug or a variant SKU already exists.',
    }),
  );
}

export function ApiUpdateProductDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({
      summary: 'Update any fields, status, categories, images, or variants of a product.',
      description:
        'Unified admin update endpoint. Switching to or keeping status "active" requires all fiscal (ncm, origin, unit) and shipping (weight, height, width, length) fields to be present.',
    }),
    ApiBearerAuth('access-token'),
    ApiParam({
      name: 'id',
      description: 'Product UUID.',
      schema: { type: 'string', format: 'uuid' },
    }),
    ApiResponse({
      status: 200,
      description: 'The product was updated.',
      schema: adminProductResponseOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'The path parameter or request body failed validation or activation requirements.',
      401: 'The access token is missing, invalid, or expired.',
      403: 'Only administrators can update products.',
      404: 'The product, a categoryId, or a variant id was not found.',
      409: 'The product slug or a variant SKU already exists.',
    }),
  );
}

export function ApiDeleteProductDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({
      summary: 'Soft-delete a product by setting its status to inactive.',
    }),
    ApiBearerAuth('access-token'),
    ApiParam({
      name: 'id',
      description: 'Product UUID.',
      schema: { type: 'string', format: 'uuid' },
    }),
    ApiResponse({
      status: 204,
      description: 'The product was marked as inactive.',
    }),
    ApiErrorResponses({
      400: 'The product id is not a valid UUID.',
      401: 'The access token is missing, invalid, or expired.',
      403: 'Only administrators can delete products.',
      404: 'The product does not exist.',
    }),
  );
}

export function ApiListPublicProductsDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({
      summary: 'List active products in the public storefront catalog.',
      description:
        'Returns only active products ordered newest-first, without internal fields such as costPrice.',
    }),
    ApiQuery({
      name: 'page',
      required: false,
      description: 'Page number (integer >= 1, default 1).',
      schema: { type: 'integer', minimum: 1, default: 1 },
    }),
    ApiQuery({
      name: 'limit',
      required: false,
      description: 'Items per page (integer between 1 and 100, default 20).',
      schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
    }),
    ApiQuery({
      name: 'categoryId',
      required: false,
      description: 'Filter active products linked to this category UUID.',
      schema: { type: 'string', format: 'uuid' },
    }),
    ApiQuery({
      name: 'categorySlug',
      required: false,
      description: 'Filter active products linked to this category slug.',
      schema: { type: 'string', example: 'vestidos' },
    }),
    ApiQuery({
      name: 'search',
      required: false,
      description: 'Case-insensitive partial match on product name.',
      schema: { type: 'string', minLength: 1, maxLength: 160 },
    }),
    ApiResponse({
      status: 200,
      description: 'Paginated list of active products.',
      schema: paginatedPublicProductsOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'One or more query parameters failed validation.',
    }),
  );
}

export function ApiGetPublicProductByIdDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({
      summary: 'Get an active product by UUID.',
    }),
    ApiParam({
      name: 'id',
      description: 'Product UUID.',
      schema: { type: 'string', format: 'uuid' },
    }),
    ApiResponse({
      status: 200,
      description: 'The active product details with variants and images.',
      schema: publicProductResponseOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'The product id is not a valid UUID.',
      404: 'The product does not exist or is not active.',
    }),
  );
}

export function ApiGetPublicProductBySlugDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({
      summary: 'Get an active product by slug.',
    }),
    ApiParam({
      name: 'slug',
      description: 'Product URL slug.',
      schema: { type: 'string', example: 'vestido-midi' },
    }),
    ApiResponse({
      status: 200,
      description: 'The active product details with variants and images.',
      schema: publicProductResponseOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'The product slug is invalid.',
      404: 'The product does not exist or is not active.',
    }),
  );
}

export function ApiListAdminProductsDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({
      summary: 'List products in any status for administrators.',
      description:
        'Returns draft, active, and inactive products ordered newest-first, including costPrice on variants.',
    }),
    ApiBearerAuth('access-token'),
    ApiQuery({
      name: 'page',
      required: false,
      description: 'Page number (integer >= 1, default 1).',
      schema: { type: 'integer', minimum: 1, default: 1 },
    }),
    ApiQuery({
      name: 'limit',
      required: false,
      description: 'Items per page (integer between 1 and 100, default 20).',
      schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
    }),
    ApiQuery({
      name: 'status',
      required: false,
      description: 'Filter by lifecycle status.',
      schema: { type: 'string', enum: Object.values(ProductStatus) },
    }),
    ApiQuery({
      name: 'categoryId',
      required: false,
      description: 'Filter products linked to this category UUID.',
      schema: { type: 'string', format: 'uuid' },
    }),
    ApiQuery({
      name: 'search',
      required: false,
      description: 'Case-insensitive partial match on product name.',
      schema: { type: 'string', minLength: 1, maxLength: 160 },
    }),
    ApiResponse({
      status: 200,
      description: 'Paginated list of products with admin fields.',
      schema: paginatedAdminProductsOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'One or more query parameters failed validation.',
      401: 'The access token is missing, invalid, or expired.',
      403: 'Only administrators can list admin products.',
    }),
  );
}

export function ApiGetAdminProductByIdDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({
      summary: 'Get a product by UUID regardless of status (admin).',
    }),
    ApiBearerAuth('access-token'),
    ApiParam({
      name: 'id',
      description: 'Product UUID.',
      schema: { type: 'string', format: 'uuid' },
    }),
    ApiResponse({
      status: 200,
      description: 'The product details including admin fields (costPrice).',
      schema: adminProductResponseOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'The product id is not a valid UUID.',
      401: 'The access token is missing, invalid, or expired.',
      403: 'Only administrators can access admin product details.',
      404: 'The product does not exist.',
    }),
  );
}
