import { HttpException } from '@nestjs/common';
import { AuthenticationException } from './authentication.exception.js';
import { AuthorizationException } from './authorization.exception.js';
import { EmilyConceitoException } from './emily-conceito.exception.js';
import { InternalException } from './internal.exception.js';
import { ResourceConflictException } from './resource-conflict.exception.js';
import { ResourceNotFoundException } from './resource-not-found.exception.js';
import { ValidationException } from './validation.exception.js';

describe('project exceptions', () => {
  it('ValidationException has status 400 and preserves all field errors', () => {
    const errors = [
      { field: 'email', code: 'VALIDATION_ERROR' as const },
      { field: 'cpf', code: 'VALIDATION_ERROR' as const },
    ];
    const exception = new ValidationException(errors);

    expect(exception).toBeInstanceOf(HttpException);
    expect(exception).toBeInstanceOf(EmilyConceitoException);
    expect(exception.getStatus()).toBe(400);
    expect(exception.errors).toEqual(errors);
  });

  it('AuthenticationException has status 401 and defaults field to null', () => {
    const exception = new AuthenticationException('UNAUTHORIZED');

    expect(exception).toBeInstanceOf(EmilyConceitoException);
    expect(exception.getStatus()).toBe(401);
    expect(exception.errors).toEqual([{ field: null, code: 'UNAUTHORIZED' }]);
  });

  it('AuthorizationException has status 403 and defaults field to null', () => {
    const exception = new AuthorizationException('FORBIDDEN');

    expect(exception).toBeInstanceOf(EmilyConceitoException);
    expect(exception.getStatus()).toBe(403);
    expect(exception.errors).toEqual([{ field: null, code: 'FORBIDDEN' }]);
  });

  it('ResourceNotFoundException has status 404 and supports optional field', () => {
    const exception = new ResourceNotFoundException('NOT_FOUND', 'id');

    expect(exception).toBeInstanceOf(EmilyConceitoException);
    expect(exception.getStatus()).toBe(404);
    expect(exception.errors).toEqual([{ field: 'id', code: 'NOT_FOUND' }]);
  });

  it('ResourceConflictException has status 409 and stores code and field', () => {
    const exception = new ResourceConflictException(
      'EMAIL_ALREADY_EXISTS',
      'email',
    );

    expect(exception).toBeInstanceOf(EmilyConceitoException);
    expect(exception.getStatus()).toBe(409);
    expect(exception.errors).toEqual([
      { field: 'email', code: 'EMAIL_ALREADY_EXISTS' },
    ]);
  });

  it('ResourceConflictException accepts a list of conflicting field errors', () => {
    const errors = [
      { field: 'email', code: 'EMAIL_ALREADY_EXISTS' as const },
      { field: 'cpf', code: 'CPF_ALREADY_EXISTS' as const },
    ];
    const exception = new ResourceConflictException(errors);

    expect(exception.getStatus()).toBe(409);
    expect(exception.errors).toEqual(errors);
  });

  it('InternalException has status 500 and defaults field to null', () => {
    const exception = new InternalException('INTERNAL_ERROR');

    expect(exception).toBeInstanceOf(EmilyConceitoException);
    expect(exception.getStatus()).toBe(500);
    expect(exception.errors).toEqual([
      { field: null, code: 'INTERNAL_ERROR' },
    ]);
  });
});
