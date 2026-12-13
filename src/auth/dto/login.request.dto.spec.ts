import { validationExceptionFactory } from '../../common/errors/validation-exception.factory.js';
import { loginRequestSchema } from './login.request.dto.js';

describe('loginRequestSchema', () => {
  it('trims and lowercases email, strips unknown keys, and does not enforce registration password rules', () => {
    const result = loginRequestSchema.parse({
      email: '  USER@Example.com  ',
      password: 'x',
      extra: 'ignored',
    });

    expect(result).toEqual({
      email: 'user@example.com',
      password: 'x',
    });
    expect(result).not.toHaveProperty('extra');
  });

  it('reports FIELD_REQUIRED when email or password is missing or blank', async () => {
    const missingResult = await loginRequestSchema['~standard'].validate({});
    expect(validationExceptionFactory(missingResult.issues!).errors).toEqual([
      { field: 'email', code: 'FIELD_REQUIRED' },
      { field: 'password', code: 'FIELD_REQUIRED' },
    ]);

    const blankResult = await loginRequestSchema['~standard'].validate({
      email: '   ',
      password: '',
    });
    expect(validationExceptionFactory(blankResult.issues!).errors).toEqual([
      { field: 'email', code: 'FIELD_REQUIRED' },
      { field: 'password', code: 'FIELD_REQUIRED' },
    ]);
  });
});
