import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  PayloadTooLargeException,
  UnauthorizedException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { AuthenticationException } from './exceptions/authentication.exception.js';
import { AuthorizationException } from './exceptions/authorization.exception.js';
import { InternalException } from './exceptions/internal.exception.js';
import { ResourceConflictException } from './exceptions/resource-conflict.exception.js';
import { ResourceNotFoundException } from './exceptions/resource-not-found.exception.js';
import { ValidationException } from './exceptions/validation.exception.js';
import { toProjectException } from './to-project-exception.js';

function createQueryFailedError(
  message: string,
  errno?: number,
  code?: string,
): QueryFailedError {
  const driverError = Object.assign(new Error(message), { errno, code });
  return new QueryFailedError('INSERT INTO `users` VALUES (?)', ['secret'], driverError);
}

describe('toProjectException', () => {
  it('returns an EmilyConceitoException instance unchanged', () => {
    const original = new ResourceConflictException(
      'EMAIL_ALREADY_EXISTS',
      'email',
    );

    expect(toProjectException(original)).toBe(original);
  });

  describe('framework HttpException conversion', () => {
    it('converts 400 BadRequestException to ValidationException with BAD_REQUEST', () => {
      const converted = toProjectException(
        new BadRequestException('Unexpected token in JSON'),
      );

      expect(converted).toBeInstanceOf(ValidationException);
      expect(converted.getStatus()).toBe(400);
      expect(converted.errors).toEqual([{ field: null, code: 'BAD_REQUEST' }]);
    });

    it('converts 401 UnauthorizedException to AuthenticationException with UNAUTHORIZED', () => {
      const converted = toProjectException(new UnauthorizedException());

      expect(converted).toBeInstanceOf(AuthenticationException);
      expect(converted.getStatus()).toBe(401);
      expect(converted.errors).toEqual([{ field: null, code: 'UNAUTHORIZED' }]);
    });

    it('converts 403 ForbiddenException to AuthorizationException with FORBIDDEN', () => {
      const converted = toProjectException(new ForbiddenException());

      expect(converted).toBeInstanceOf(AuthorizationException);
      expect(converted.getStatus()).toBe(403);
      expect(converted.errors).toEqual([{ field: null, code: 'FORBIDDEN' }]);
    });

    it('converts 404 NotFoundException to ResourceNotFoundException with NOT_FOUND', () => {
      const converted = toProjectException(new NotFoundException());

      expect(converted).toBeInstanceOf(ResourceNotFoundException);
      expect(converted.getStatus()).toBe(404);
      expect(converted.errors).toEqual([{ field: null, code: 'NOT_FOUND' }]);
    });

    it('converts 409 ConflictException to ResourceConflictException with CONFLICT', () => {
      const converted = toProjectException(new ConflictException());

      expect(converted).toBeInstanceOf(ResourceConflictException);
      expect(converted.getStatus()).toBe(409);
      expect(converted.errors).toEqual([{ field: null, code: 'CONFLICT' }]);
    });

    it('converts other 4xx HttpExceptions like 400 with BAD_REQUEST', () => {
      const converted = toProjectException(new PayloadTooLargeException());

      expect(converted).toBeInstanceOf(ValidationException);
      expect(converted.getStatus()).toBe(400);
      expect(converted.errors).toEqual([{ field: null, code: 'BAD_REQUEST' }]);
    });

    it('converts 5xx HttpExceptions to InternalException with INTERNAL_ERROR', () => {
      const converted = toProjectException(new BadGatewayException());

      expect(converted).toBeInstanceOf(InternalException);
      expect(converted.getStatus()).toBe(500);
      expect(converted.errors).toEqual([
        { field: null, code: 'INTERNAL_ERROR' },
      ]);
    });
  });

  describe('QueryFailedError with MySQL errno 1062', () => {
    it('maps UQ_users_email to EMAIL_ALREADY_EXISTS on field email', () => {
      const error = createQueryFailedError(
        "Duplicate entry 'ana@example.com' for key 'users.UQ_users_email'",
        1062,
        'ER_DUP_ENTRY',
      );

      const converted = toProjectException(error);

      expect(converted).toBeInstanceOf(ResourceConflictException);
      expect(converted.getStatus()).toBe(409);
      expect(converted.errors).toEqual([
        { field: 'email', code: 'EMAIL_ALREADY_EXISTS' },
      ]);
    });

    it('maps UQ_users_cpf to CPF_ALREADY_EXISTS on field cpf', () => {
      const error = createQueryFailedError(
        "Duplicate entry '12345678901' for key 'users.UQ_users_cpf'",
        1062,
        'ER_DUP_ENTRY',
      );

      const converted = toProjectException(error);

      expect(converted).toBeInstanceOf(ResourceConflictException);
      expect(converted.getStatus()).toBe(409);
      expect(converted.errors).toEqual([
        { field: 'cpf', code: 'CPF_ALREADY_EXISTS' },
      ]);
    });

    it('falls back to CONFLICT with null field when constraint name is unknown', () => {
      const error = createQueryFailedError(
        "Duplicate entry 'value' for key 'other_table.UQ_unknown'",
        1062,
        'ER_DUP_ENTRY',
      );

      const converted = toProjectException(error);

      expect(converted).toBeInstanceOf(ResourceConflictException);
      expect(converted.getStatus()).toBe(409);
      expect(converted.errors).toEqual([{ field: null, code: 'CONFLICT' }]);
    });
  });

  it('converts other QueryFailedError instances to InternalException', () => {
    const error = createQueryFailedError(
      'Deadlock found when trying to get lock',
      1213,
      'ER_LOCK_DEADLOCK',
    );

    const converted = toProjectException(error);

    expect(converted).toBeInstanceOf(InternalException);
    expect(converted.getStatus()).toBe(500);
    expect(converted.errors).toEqual([{ field: null, code: 'INTERNAL_ERROR' }]);
  });

  it('converts any unexpected error or non-Error value to InternalException', () => {
    for (const unexpected of [
      new TypeError('Cannot read properties of undefined'),
      'plain string failure',
      null,
    ]) {
      const converted = toProjectException(unexpected);

      expect(converted).toBeInstanceOf(InternalException);
      expect(converted.getStatus()).toBe(500);
      expect(converted.errors).toEqual([
        { field: null, code: 'INTERNAL_ERROR' },
      ]);
    }
  });
});
