import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { ApiErrorResponses } from '../../common/swagger/decorators/api-error-responses.decorator.js';
import { userResponseOpenApiSchema } from '../../users/swagger/user-response.schema.js';

const loginResponseSchema = {
  type: 'object',
  required: ['accessToken'],
  properties: {
    accessToken: { type: 'string', description: 'Signed JWT access token.' },
  },
};

export function ApiRegisterDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({ summary: 'Register a customer account.' }),
    ApiResponse({
      status: 201,
      description: 'The account was created.',
      schema: userResponseOpenApiSchema,
    }),
    ApiErrorResponses({
      400: 'The request body failed validation.',
      409: 'The email or CPF is already registered.',
    }),
  );
}

export function ApiLoginDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({ summary: 'Sign in and obtain an access token.' }),
    ApiResponse({
      status: 200,
      description: 'Authentication succeeded.',
      schema: loginResponseSchema,
    }),
    ApiErrorResponses({
      400: 'The request body failed validation.',
      401: 'The email or password is invalid.',
    }),
  );
}

export function ApiCurrentUserDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({
      summary: 'Get the authenticated user profile.',
      description:
        'Click Authorize and paste only the access token, without the "Bearer " prefix. Swagger sends it in the Authorization: Bearer header.',
    }),
    ApiBearerAuth('access-token'),
    ApiResponse({
      status: 200,
      description: 'The authenticated public user profile.',
      schema: userResponseOpenApiSchema,
    }),
    ApiErrorResponses({
      401: 'The access token is missing, invalid, or expired.',
    }),
  );
}
