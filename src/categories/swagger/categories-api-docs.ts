import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';
import { ApiErrorResponses } from '../../common/swagger/decorators/api-error-responses.decorator.js';
import {
  categoryListResponseOpenApiSchema,
  categoryResponseOpenApiSchema,
} from './category-response.schema.js';

export function ApiListCategoriesDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({ summary: 'List all product categories.' }),
    ApiResponse({
      status: 200,
      description: 'Categories ordered alphabetically by name.',
      schema: categoryListResponseOpenApiSchema,
    }),
  );
}

export function ApiCreateCategoryDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({ summary: 'Create a product category.' }),
    ApiBearerAuth('access-token'),
    ApiResponse({
      status: 201,
      description: 'The category was created.',
      schema: categoryResponseOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'The request body failed validation.',
      401: 'The access token is missing, invalid, or expired.',
      403: 'Only administrators can create categories.',
      409: 'A category with this slug already exists.',
    }),
  );
}

export function ApiUpdateCategoryDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({ summary: 'Update an existing product category.' }),
    ApiBearerAuth('access-token'),
    ApiParam({
      name: 'id',
      description: 'Category UUID.',
      schema: { type: 'string', format: 'uuid' },
    }),
    ApiResponse({
      status: 200,
      description: 'The category was updated.',
      schema: categoryResponseOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'The path parameter or request body failed validation.',
      401: 'The access token is missing, invalid, or expired.',
      403: 'Only administrators can update categories.',
      404: 'The category does not exist.',
      409: 'A category with this slug already exists.',
    }),
  );
}

export function ApiDeleteCategoryDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({ summary: 'Delete an unused product category.' }),
    ApiBearerAuth('access-token'),
    ApiParam({
      name: 'id',
      description: 'Category UUID.',
      schema: { type: 'string', format: 'uuid' },
    }),
    ApiResponse({
      status: 204,
      description: 'The category was deleted.',
    }),
    ApiErrorResponses({
      400: 'The category id is not a valid UUID.',
      401: 'The access token is missing, invalid, or expired.',
      403: 'Only administrators can delete categories.',
      404: 'The category does not exist.',
      409: 'The category is still linked to one or more products.',
    }),
  );
}
