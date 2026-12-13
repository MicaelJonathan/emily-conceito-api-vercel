import type { StandardSchemaValidationPipeOptions } from '@nestjs/common';
import { type ErrorCode, isErrorCode } from './error-catalog.js';
import type { ErrorDetail } from './error-response.js';
import { ValidationException } from './exceptions/validation.exception.js';

export type ValidationIssues = Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0];

function formatFieldPath(path: ValidationIssues[number]['path']): string | null {
  if (!path || path.length === 0) {
    return null;
  }

  return path
    .map((segment) =>
      typeof segment === 'object' && segment !== null && 'key' in segment
        ? String(segment.key)
        : String(segment),
    )
    .join('.');
}

export function validationExceptionFactory(
  issues: ValidationIssues,
): ValidationException {
  const errors: ErrorDetail[] = issues.map((issue) => {
    const code: ErrorCode = isErrorCode(issue.message)
      ? issue.message
      : 'VALIDATION_ERROR';

    return {
      field: formatFieldPath(issue.path),
      code,
    };
  });

  return new ValidationException(errors);
}
