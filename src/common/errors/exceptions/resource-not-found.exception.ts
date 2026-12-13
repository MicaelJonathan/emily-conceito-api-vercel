import { HttpStatus } from '@nestjs/common';
import type { ErrorCode } from '../error-catalog.js';
import { EmilyConceitoException } from './emily-conceito.exception.js';

export class ResourceNotFoundException extends EmilyConceitoException {
  constructor(code: ErrorCode = 'NOT_FOUND', field: string | null = null) {
    super(HttpStatus.NOT_FOUND, [{ field, code }]);
  }
}
