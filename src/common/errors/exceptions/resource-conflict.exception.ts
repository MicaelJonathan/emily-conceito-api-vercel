import { HttpStatus } from '@nestjs/common';
import type { ErrorCode } from '../error-catalog.js';
import { EmilyConceitoException } from './emily-conceito.exception.js';

export class ResourceConflictException extends EmilyConceitoException {
  constructor(code: ErrorCode = 'CONFLICT', field: string | null = null) {
    super(HttpStatus.CONFLICT, [{ field, code }]);
  }
}
