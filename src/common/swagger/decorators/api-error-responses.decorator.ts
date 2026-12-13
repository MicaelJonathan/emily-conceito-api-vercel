import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { errorResponseSchema } from '../schemas/error-response.schema.js';

export function ApiErrorResponses(
  responses: Record<number, string>,
): MethodDecorator {
  return applyDecorators(
    ...Object.entries(responses).map(([status, description]) =>
      ApiResponse({
        status: Number(status),
        description,
        schema: errorResponseSchema,
      }),
    ),
  );
}
