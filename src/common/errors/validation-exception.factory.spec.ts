import { z } from 'zod';
import { errorCode } from './error-catalog.js';
import { ValidationException } from './exceptions/validation.exception.js';
import { validationExceptionFactory } from './validation-exception.factory.js';

describe('validationExceptionFactory', () => {
  it('converts several Zod issues at once with their known error codes', async () => {
    const schema = z.object({
      email: z.email({ error: errorCode('BAD_REQUEST') }),
      cpf: z.string({ error: errorCode('VALIDATION_ERROR') }).length(11, {
        error: errorCode('VALIDATION_ERROR'),
      }),
    });

    const result = await schema['~standard'].validate({
      email: 'not-an-email',
      cpf: '123',
    });

    expect(result.issues).toBeDefined();
    const exception = validationExceptionFactory(result.issues!);

    expect(exception).toBeInstanceOf(ValidationException);
    expect(exception.getStatus()).toBe(400);
    expect(exception.errors).toEqual([
      { field: 'email', code: 'BAD_REQUEST' },
      { field: 'cpf', code: 'VALIDATION_ERROR' },
    ]);
  });

  it('formats nested paths from both primitive keys and PathSegment objects', () => {
    const exception = validationExceptionFactory([
      {
        message: 'BAD_REQUEST',
        path: ['address', { key: 'street' }],
      },
      {
        message: 'VALIDATION_ERROR',
        path: ['items', 0, { key: 'quantity' }],
      },
    ]);

    expect(exception.errors).toEqual([
      { field: 'address.street', code: 'BAD_REQUEST' },
      { field: 'items.0.quantity', code: 'VALIDATION_ERROR' },
    ]);
  });

  it('sets field to null when issue path is empty or omitted', () => {
    const exception = validationExceptionFactory([
      { message: 'BAD_REQUEST', path: [] },
      { message: 'BAD_REQUEST' },
    ]);

    expect(exception.errors).toEqual([
      { field: null, code: 'BAD_REQUEST' },
      { field: null, code: 'BAD_REQUEST' },
    ]);
  });

  it('falls back to VALIDATION_ERROR when the issue message is not a known ErrorCode', async () => {
    const schema = z.object({
      age: z.number(),
    });

    const result = await schema['~standard'].validate({ age: 'twenty' });
    expect(result.issues).toBeDefined();

    const exception = validationExceptionFactory([
      ...result.issues!,
      { message: 'NOT_IN_CATALOG', path: ['other'] },
    ]);

    expect(exception.errors).toEqual([
      { field: 'age', code: 'VALIDATION_ERROR' },
      { field: 'other', code: 'VALIDATION_ERROR' },
    ]);
  });
});
