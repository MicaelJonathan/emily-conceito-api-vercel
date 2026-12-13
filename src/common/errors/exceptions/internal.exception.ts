import { HttpStatus } from '@nestjs/common';
import type { ErrorCode } from '../error-catalog.js';
import { EmilyConceitoException } from './emily-conceito.exception.js';

export class InternalException extends EmilyConceitoException {
  constructor(code: ErrorCode = 'INTERNAL_ERROR', field: string | null = null) {
    super(HttpStatus.INTERNAL_SERVER_ERROR, [{ field, code }]);
  }
}
