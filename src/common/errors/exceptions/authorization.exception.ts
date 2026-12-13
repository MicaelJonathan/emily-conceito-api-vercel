import { HttpStatus } from '@nestjs/common';
import type { ErrorCode } from '../error-catalog.js';
import { EmilyConceitoException } from './emily-conceito.exception.js';

export class AuthorizationException extends EmilyConceitoException {
  constructor(code: ErrorCode = 'FORBIDDEN', field: string | null = null) {
    super(HttpStatus.FORBIDDEN, [{ field, code }]);
  }
}
