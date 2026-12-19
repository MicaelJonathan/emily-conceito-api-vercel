import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { ApiErrorResponses } from '../../common/swagger/decorators/api-error-responses.decorator.js';
import { uploadImageResponseOpenApiSchema } from './upload-image-response.schema.js';

export function ApiUploadProductImageDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({
      summary: 'Upload a product image to Cloudinary.',
      description:
        'Accepts a single JPEG, PNG, or WebP file up to 5 MB and returns the hosted Cloudinary HTTPS URL and publicId.',
    }),
    ApiBearerAuth('access-token'),
    ApiConsumes('multipart/form-data'),
    ApiBody({
      required: true,
      schema: {
        type: 'object',
        required: ['file'],
        properties: {
          file: {
            type: 'string',
            format: 'binary',
            description: 'Product image file (JPEG, PNG, or WebP, max 5 MB).',
          },
        },
      },
    }),
    ApiResponse({
      status: 201,
      description: 'The image was uploaded to Cloudinary.',
      schema: uploadImageResponseOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'The image file is missing, oversized, or uses an unsupported format.',
      401: 'The access token is missing, invalid, or expired.',
      403: 'Only administrators can upload product images.',
      500: 'The image could not be uploaded to Cloudinary.',
    }),
  );
}
