import { HttpException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { AuthenticationException } from './exceptions/authentication.exception.js';
import { AuthorizationException } from './exceptions/authorization.exception.js';
import { EmilyConceitoException } from './exceptions/emily-conceito.exception.js';
import { InternalException } from './exceptions/internal.exception.js';
import { ResourceConflictException } from './exceptions/resource-conflict.exception.js';
import { ResourceNotFoundException } from './exceptions/resource-not-found.exception.js';
import { ValidationException } from './exceptions/validation.exception.js';
import {
  UNIQUE_CONSTRAINTS,
  type UniqueConstraintMapping,
} from './unique-constraints.js';

const MYSQL_DUPLICATE_ENTRY_ERRNO = 1062;

interface MysqlDriverError extends Error {
  errno?: number;
  code?: string;
  sqlMessage?: string;
}

const SORTED_UNIQUE_CONSTRAINTS: readonly [string, UniqueConstraintMapping][] =
  Object.entries(UNIQUE_CONSTRAINTS).sort((a, b) => b[0].length - a[0].length);

function convertHttpException(exception: HttpException): EmilyConceitoException {
  const status = exception.getStatus();

  switch (status) {
    case 400:
      return new ValidationException([{ field: null, code: 'BAD_REQUEST' }]);
    case 401:
      return new AuthenticationException('UNAUTHORIZED');
    case 403:
      return new AuthorizationException('FORBIDDEN');
    case 404:
      return new ResourceNotFoundException('NOT_FOUND');
    case 409:
      return new ResourceConflictException('CONFLICT');
    default:
      if (status >= 400 && status < 500) {
        return new ValidationException([{ field: null, code: 'BAD_REQUEST' }]);
      }
      return new InternalException('INTERNAL_ERROR');
  }
}

function convertQueryFailedError(
  error: QueryFailedError<MysqlDriverError>,
): EmilyConceitoException {
  const driverError = error.driverError;

  if (driverError?.errno === MYSQL_DUPLICATE_ENTRY_ERRNO) {
    const driverMessage =
      driverError.sqlMessage ?? driverError.message ?? error.message ?? '';

    for (const [constraintName, mapping] of SORTED_UNIQUE_CONSTRAINTS) {
      if (driverMessage.includes(constraintName)) {
        return new ResourceConflictException(mapping.code, mapping.field);
      }
    }

    return new ResourceConflictException('CONFLICT');
  }

  return new InternalException('INTERNAL_ERROR');
}

export function toProjectException(error: unknown): EmilyConceitoException {
  if (error instanceof EmilyConceitoException) {
    return error;
  }

  if (error instanceof HttpException) {
    return convertHttpException(error);
  }

  if (error instanceof QueryFailedError) {
    return convertQueryFailedError(error as QueryFailedError<MysqlDriverError>);
  }

  return new InternalException('INTERNAL_ERROR');
}
