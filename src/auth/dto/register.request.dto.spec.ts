import { validationExceptionFactory } from '../../common/errors/validation-exception.factory.js';
import { registerRequestSchema } from './register.request.dto.js';

describe('registerRequestSchema', () => {
  const validInput = {
    name: '  Emily Silva  ',
    email: '  Emily.Silva@Example.COM ',
    cpf: '529.982.247-25',
    password: 'senha123',
  };

  it('normalizes name, email, and cpf and strips unknown keys such as role', () => {
    const result = registerRequestSchema.parse({
      ...validInput,
      role: 'admin',
    });

    expect(result).toEqual({
      name: 'Emily Silva',
      email: 'emily.silva@example.com',
      cpf: '52998224725',
      password: 'senha123',
    });
    expect(result).not.toHaveProperty('role');
  });

  it('reports all validation errors at once across fields and password rules', async () => {
    const result = await registerRequestSchema['~standard'].validate({
      name: 'A',
      email: 'not-an-email',
      cpf: '111.111.111-11',
      password: 'short',
    });

    expect(result.issues).toBeDefined();
    const exception = validationExceptionFactory(result.issues!);

    expect(exception.errors).toEqual([
      { field: 'name', code: 'NAME_INVALID' },
      { field: 'email', code: 'EMAIL_INVALID' },
      { field: 'cpf', code: 'CPF_INVALID' },
      { field: 'password', code: 'PASSWORD_TOO_SHORT' },
      { field: 'password', code: 'PASSWORD_REQUIRES_LETTER_AND_NUMBER' },
    ]);
  });

  it('reports FIELD_REQUIRED for every missing field', async () => {
    const result = await registerRequestSchema['~standard'].validate({});

    expect(result.issues).toBeDefined();
    const exception = validationExceptionFactory(result.issues!);

    expect(exception.errors).toEqual([
      { field: 'name', code: 'FIELD_REQUIRED' },
      { field: 'email', code: 'FIELD_REQUIRED' },
      { field: 'cpf', code: 'FIELD_REQUIRED' },
      { field: 'password', code: 'FIELD_REQUIRED' },
    ]);
  });

  it('accepts lowercase/Unicode letters + digits without requiring uppercase or symbols', () => {
    expect(
      registerRequestSchema.safeParse({ ...validInput, password: 'ação1234' })
        .success,
    ).toBe(true);
  });

  it('rejects passwords without letters or without digits', async () => {
    for (const badPassword of ['12345678', 'abcdefgh']) {
      const result = await registerRequestSchema['~standard'].validate({
        ...validInput,
        password: badPassword,
      });
      const exception = validationExceptionFactory(result.issues!);
      expect(exception.errors).toEqual([
        { field: 'password', code: 'PASSWORD_REQUIRES_LETTER_AND_NUMBER' },
      ]);
    }
  });

  it('enforces the 72-byte bcrypt limit using UTF-8 byte length', async () => {
    const exact72Bytes = 'a1' + 'b'.repeat(70);
    expect(
      registerRequestSchema.safeParse({ ...validInput, password: exact72Bytes })
        .success,
    ).toBe(true);

    // 38 characters, but 2 + 36 * 2 = 74 UTF-8 bytes (> 72).
    const multiByteOver72 = 'a1' + 'é'.repeat(36);
    const result = await registerRequestSchema['~standard'].validate({
      ...validInput,
      password: multiByteOver72,
    });
    const exception = validationExceptionFactory(result.issues!);

    expect(exception.errors).toEqual([
      { field: 'password', code: 'PASSWORD_TOO_LONG' },
    ]);
  });
});
