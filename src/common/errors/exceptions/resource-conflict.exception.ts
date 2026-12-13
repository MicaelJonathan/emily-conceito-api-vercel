import { HttpStatus } from '@nestjs/common';
import type { ErrorCode } from '../error-catalog.js';
import type { ErrorDetail } from '../error-response.js';
import { EmilyConceitoException } from './emily-conceito.exception.js';

export class ResourceConflictException extends EmilyConceitoException {
  constructor(errors: readonly ErrorDetail[]);
  constructor(code?: ErrorCode, field?: string | null);
  constructor(
    codeOrErrors: ErrorCode | readonly ErrorDetail[] = 'CONFLICT',
    field: string | null = null,
  ) {
    if (Array.isArray(codeOrErrors)) {
      super(HttpStatus.CONFLICT, codeOrErrors);
      return;
    }

    super(HttpStatus.CONFLICT, [
      { field, code: codeOrErrors as ErrorCode },
    ]);
  }
}
