import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';
import { ApiErrorResponses } from '../../common/swagger/decorators/api-error-responses.decorator.js';
import { adminProductResponseOpenApiSchema } from './product-response.schema.js';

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
