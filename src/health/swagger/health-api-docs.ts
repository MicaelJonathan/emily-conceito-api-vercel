import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

export function ApiHealthCheckDocumentation(): MethodDecorator {
  return applyDecorators(
    ApiOperation({ summary: 'Check API health.' }),
    ApiResponse({
      status: 200,
      description: 'The API is healthy.',
      schema: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['ok'] },
        },
      },
    }),
  );
}
