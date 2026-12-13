import { HttpStatus } from '@nestjs/common';
import type { ErrorDetail } from '../error-response.js';
import { EmilyConceitoException } from './emily-conceito.exception.js';

export class ValidationException extends EmilyConceitoException {
  constructor(errors: readonly ErrorDetail[]) {
    super(HttpStatus.BAD_REQUEST, errors);
  }
}
