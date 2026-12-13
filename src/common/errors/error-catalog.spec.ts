import { ERROR_MESSAGES, errorCode, isErrorCode } from './error-catalog.js';

describe('error-catalog', () => {
  it('defines a non-empty message for every error code', () => {
    const entries = Object.entries(ERROR_MESSAGES);

    expect(entries.length).toBeGreaterThanOrEqual(9);
    for (const [, message] of entries) {
      expect(typeof message).toBe('string');
      expect(message.trim().length).toBeGreaterThan(0);
    }
  });

  it('returns the typed error code string via errorCode()', () => {
    expect(errorCode('VALIDATION_ERROR')).toBe('VALIDATION_ERROR');
    expect(errorCode('EMAIL_ALREADY_EXISTS')).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('identifies known error codes via isErrorCode()', () => {
    expect(isErrorCode('INTERNAL_ERROR')).toBe(true);
    expect(isErrorCode('UNKNOWN_CODE')).toBe(false);
    expect(isErrorCode('toString')).toBe(false);
  });
});
