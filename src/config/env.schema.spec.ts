import { validateEnv } from './env.schema.js';

const validDatabaseUrl = 'mysql://user:s3cr3t@db.example.com:3306/store';
const validJwtSecret = 'a'.repeat(32);
const validCloudinaryUrl = 'cloudinary://123456789:s3cr3tK3y@emily-conceito';

const validBaseEnv = {
  PORT: '3000',
  DATABASE_URL: validDatabaseUrl,
  JWT_SECRET: validJwtSecret,
  CLOUDINARY_URL: validCloudinaryUrl,
};

describe('validateEnv', () => {
  it('returns the typed config for valid input', () => {
    const env = validateEnv(validBaseEnv);

    expect(env).toEqual({
      PORT: 3000,
      DATABASE_URL: validDatabaseUrl,
      DATABASE_SSL: true,
      SWAGGER_ENABLED: false,
      JWT_SECRET: validJwtSecret,
      JWT_EXPIRES_IN: '1h',
      CLOUDINARY_URL: validCloudinaryUrl,
    });
  });

  describe('SWAGGER_ENABLED', () => {
    it('defaults to false', () => {
      expect(validateEnv(validBaseEnv).SWAGGER_ENABLED).toBe(false);
    });

    it('enables Swagger only when set to "true"', () => {
      expect(
        validateEnv({ ...validBaseEnv, SWAGGER_ENABLED: 'true' })
          .SWAGGER_ENABLED,
      ).toBe(true);
    });

    it('disables Swagger when set to "false"', () => {
      expect(
        validateEnv({ ...validBaseEnv, SWAGGER_ENABLED: 'false' })
          .SWAGGER_ENABLED,
      ).toBe(false);
    });

    it.each(['yes', '1', 'TRUE', ''])('fails for %j', (value) => {
      expect(() =>
        validateEnv({ ...validBaseEnv, SWAGGER_ENABLED: value }),
      ).toThrow(/SWAGGER_ENABLED: must be "true" or "false"/);
    });
  });

  describe('DATABASE_SSL', () => {
    it('defaults to true when not set', () => {
      expect(validateEnv(validBaseEnv).DATABASE_SSL).toBe(true);
    });

    it('is true for "true"', () => {
      expect(
        validateEnv({ ...validBaseEnv, DATABASE_SSL: 'true' }).DATABASE_SSL,
      ).toBe(true);
    });

    it('is false for "false"', () => {
      expect(
        validateEnv({ ...validBaseEnv, DATABASE_SSL: 'false' }).DATABASE_SSL,
      ).toBe(false);
    });

    it.each(['yes', '1', 'TRUE', ''])('fails for %j', (value) => {
      expect(() =>
        validateEnv({ ...validBaseEnv, DATABASE_SSL: value }),
      ).toThrow(/DATABASE_SSL: must be "true" or "false"/);
    });
  });

  describe('JWT_SECRET and JWT_EXPIRES_IN', () => {
    it('fails when JWT_SECRET is missing', () => {
      expect(() =>
        validateEnv({
          PORT: '3000',
          DATABASE_URL: validDatabaseUrl,
          CLOUDINARY_URL: validCloudinaryUrl,
        }),
      ).toThrow(/JWT_SECRET: is required/);
    });

    it('fails when JWT_SECRET is shorter than 32 characters without leaking its value', () => {
      const shortSecret = 'TooShortJwtSecretValue123';
      let message = '';
      try {
        validateEnv({ ...validBaseEnv, JWT_SECRET: shortSecret });
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).toMatch(/JWT_SECRET: must be at least 32 characters/);
      expect(message).not.toContain(shortSecret);
    });

    it('defaults JWT_EXPIRES_IN to 1h when omitted', () => {
      expect(validateEnv(validBaseEnv).JWT_EXPIRES_IN).toBe('1h');
    });

    it.each(['30s', '15m', '2h', '7d'])(
      'accepts valid JWT_EXPIRES_IN %s',
      (expiresIn) => {
        expect(
          validateEnv({ ...validBaseEnv, JWT_EXPIRES_IN: expiresIn })
            .JWT_EXPIRES_IN,
        ).toBe(expiresIn);
      },
    );

    it.each(['60', '1w', 'abc', ''])(
      'fails for invalid JWT_EXPIRES_IN %j',
      (expiresIn) => {
        expect(() =>
          validateEnv({ ...validBaseEnv, JWT_EXPIRES_IN: expiresIn }),
        ).toThrow(/JWT_EXPIRES_IN:/);
      },
    );
  });

  describe('CLOUDINARY_URL', () => {
    it('fails when CLOUDINARY_URL is missing', () => {
      expect(() =>
        validateEnv({
          PORT: '3000',
          DATABASE_URL: validDatabaseUrl,
          JWT_SECRET: validJwtSecret,
        }),
      ).toThrow(/CLOUDINARY_URL: is required/);
    });

    it.each([
      'https://123:secret@emily-conceito',
      'cloudinary://emily-conceito',
      'cloudinary://onlykey@emily-conceito',
      'cloudinary://:onlysecret@emily-conceito',
      'not a url',
    ])('fails for invalid CLOUDINARY_URL %j', (value) => {
      expect(() =>
        validateEnv({ ...validBaseEnv, CLOUDINARY_URL: value }),
      ).toThrow(
        /CLOUDINARY_URL: must be a valid URL with the cloudinary protocol/,
      );
    });

    it('never includes the CLOUDINARY_URL value in the error message', () => {
      const secretUrl = 'https://key:SuperSecretCloudinaryKey@my-cloud';

      let message = '';
      try {
        validateEnv({ ...validBaseEnv, CLOUDINARY_URL: secretUrl });
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).toContain('CLOUDINARY_URL');
      expect(message).not.toContain(secretUrl);
      expect(message).not.toContain('SuperSecretCloudinaryKey');
    });
  });

  it('drops variables that are not in the schema', () => {
    const env = validateEnv({
      ...validBaseEnv,
      OTHER: 'value',
    });

    expect(env).not.toHaveProperty('OTHER');
  });

  it('fails when DATABASE_URL is missing', () => {
    expect(() =>
      validateEnv({
        PORT: '3000',
        JWT_SECRET: validJwtSecret,
        CLOUDINARY_URL: validCloudinaryUrl,
      }),
    ).toThrow(/DATABASE_URL: is required/);
  });

  it('fails when DATABASE_URL does not use the mysql protocol', () => {
    expect(() =>
      validateEnv({
        ...validBaseEnv,
        DATABASE_URL: 'postgres://user:pass@db.example.com:5432/store',
      }),
    ).toThrow(/DATABASE_URL: must be a valid URL with the mysql protocol/);
  });

  it('fails when DATABASE_URL is not a URL', () => {
    expect(() =>
      validateEnv({ ...validBaseEnv, DATABASE_URL: 'not a url' }),
    ).toThrow(/DATABASE_URL: must be a valid URL with the mysql protocol/);
  });

  it.each(['abc', '0', '65536', '3000.5'])(
    'fails when PORT is %s',
    (port) => {
      expect(() => validateEnv({ ...validBaseEnv, PORT: port })).toThrow(
        /PORT: must be an integer between 1 and 65535/,
      );
    },
  );

  it('fails when PORT is missing', () => {
    expect(() =>
      validateEnv({
        DATABASE_URL: validDatabaseUrl,
        JWT_SECRET: validJwtSecret,
        CLOUDINARY_URL: validCloudinaryUrl,
      }),
    ).toThrow(/PORT: is required/);
  });

  it('lists every invalid variable at once', () => {
    expect(() => validateEnv({})).toThrow(
      /PORT[\s\S]*DATABASE_URL[\s\S]*JWT_SECRET[\s\S]*CLOUDINARY_URL/,
    );
  });

  it('never includes the DATABASE_URL value in the error message', () => {
    const secretUrl = 'postgres://user:SuperSecretPassword@db.example.com/store';

    let message = '';
    try {
      validateEnv({ ...validBaseEnv, DATABASE_URL: secretUrl });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain('DATABASE_URL');
    expect(message).not.toContain(secretUrl);
    expect(message).not.toContain('SuperSecretPassword');
  });
});
