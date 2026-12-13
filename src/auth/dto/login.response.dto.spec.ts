import { loginResponseSchema } from './login.response.dto.js';

describe('loginResponseSchema', () => {
  it('keeps only accessToken and strips any extra properties', async () => {
    const result = await loginResponseSchema['~standard'].validate({
      accessToken: 'jwt-token-value',
      passwordHash: '$2b$11$secret',
      internalField: true,
    });

    expect(result.issues).toBeUndefined();
    if (!result.issues) {
      expect(result.value).toEqual({ accessToken: 'jwt-token-value' });
      expect(Object.keys(result.value)).toEqual(['accessToken']);
    }
  });
});
