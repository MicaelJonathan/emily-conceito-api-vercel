import { HttpException, HttpStatus } from '@nestjs/common';
import type { ErrorDetail } from '../error-response.js';

export class EmilyConceitoException extends HttpException {
  readonly errors: readonly ErrorDetail[];

  constructor(status: HttpStatus, errors: readonly ErrorDetail[]) {
    super({ statusCode: status, errors }, status);
    this.errors = errors;
  }
}
