import { validateEnv } from './env.schema.js';

const validDatabaseUrl = 'mysql://user:s3cr3t@db.example.com:3306/store';

describe('validateEnv', () => {
  it('returns the typed config for valid input', () => {
    const env = validateEnv({ PORT: '3000', DATABASE_URL: validDatabaseUrl });

    expect(env).toEqual({
      PORT: 3000,
      DATABASE_URL: validDatabaseUrl,
      DATABASE_SSL: true,
    });
  });

  describe('DATABASE_SSL', () => {
    const base = { PORT: '3000', DATABASE_URL: validDatabaseUrl };

    it('defaults to true when not set', () => {
      expect(validateEnv(base).DATABASE_SSL).toBe(true);
    });

    it('is true for "true"', () => {
      expect(validateEnv({ ...base, DATABASE_SSL: 'true' }).DATABASE_SSL).toBe(
        true,
      );
    });

    it('is false for "false"', () => {
      expect(
        validateEnv({ ...base, DATABASE_SSL: 'false' }).DATABASE_SSL,
      ).toBe(false);
    });

    it.each(['yes', '1', 'TRUE', ''])('fails for %j', (value) => {
      expect(() => validateEnv({ ...base, DATABASE_SSL: value })).toThrow(
        /DATABASE_SSL: must be "true" or "false"/,
      );
    });
  });

  it('drops variables that are not in the schema', () => {
    const env = validateEnv({
      PORT: '3000',
      DATABASE_URL: validDatabaseUrl,
      OTHER: 'value',
    });

    expect(env).not.toHaveProperty('OTHER');
  });

  it('fails when DATABASE_URL is missing', () => {
    expect(() => validateEnv({ PORT: '3000' })).toThrow(
      /DATABASE_URL: is required/,
    );
  });

  it('fails when DATABASE_URL does not use the mysql protocol', () => {
    expect(() =>
      validateEnv({
        PORT: '3000',
        DATABASE_URL: 'postgres://user:pass@db.example.com:5432/store',
      }),
    ).toThrow(/DATABASE_URL: must be a valid URL with the mysql protocol/);
  });

  it('fails when DATABASE_URL is not a URL', () => {
    expect(() =>
      validateEnv({ PORT: '3000', DATABASE_URL: 'not a url' }),
    ).toThrow(/DATABASE_URL: must be a valid URL with the mysql protocol/);
  });

  it.each(['abc', '0', '65536', '3000.5'])(
    'fails when PORT is %s',
    (port) => {
      expect(() =>
        validateEnv({ PORT: port, DATABASE_URL: validDatabaseUrl }),
      ).toThrow(/PORT: must be an integer between 1 and 65535/);
    },
  );

  it('fails when PORT is missing', () => {
    expect(() => validateEnv({ DATABASE_URL: validDatabaseUrl })).toThrow(
      /PORT: is required/,
    );
  });

  it('lists every invalid variable at once', () => {
    expect(() => validateEnv({})).toThrow(/PORT[\s\S]*DATABASE_URL/);
  });

  it('never includes the DATABASE_URL value in the error message', () => {
    const secretUrl = 'postgres://user:SuperSecretPassword@db.example.com/store';

    let message = '';
    try {
      validateEnv({ PORT: '3000', DATABASE_URL: secretUrl });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain('DATABASE_URL');
    expect(message).not.toContain(secretUrl);
    expect(message).not.toContain('SuperSecretPassword');
  });
});
