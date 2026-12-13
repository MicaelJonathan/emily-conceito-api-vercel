import { healthResponseSchema } from './health.response.dto.js';

describe('healthResponseSchema', () => {
  it('keeps only status "ok" and strips extra fields', async () => {
    const result = await healthResponseSchema['~standard'].validate({
      status: 'ok',
      extra: 'ignored',
    });

    expect(result.issues).toBeUndefined();
    if (!result.issues) {
      expect(result.value).toEqual({ status: 'ok' });
      expect(Object.keys(result.value)).toEqual(['status']);
    }
  });
});
