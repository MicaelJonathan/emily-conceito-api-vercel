import { HttpStatus } from '@nestjs/common';
import type { ErrorCode } from '../error-catalog.js';
import { EmilyConceitoException } from './emily-conceito.exception.js';

export class AuthenticationException extends EmilyConceitoException {
  constructor(code: ErrorCode = 'UNAUTHORIZED', field: string | null = null) {
    super(HttpStatus.UNAUTHORIZED, [{ field, code }]);
  }
}
