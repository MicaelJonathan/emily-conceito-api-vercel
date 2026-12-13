import { buildDatabaseOptions } from './database-options.js';

const validDatabaseUrl = 'mysql://user:s3cr3t@db.example.com:3306/store';

describe('buildDatabaseOptions', () => {
  it('sets ssl with TLSv1.2 and certificate validation when DATABASE_SSL is true', () => {
    const options = buildDatabaseOptions({
      DATABASE_URL: validDatabaseUrl,
      DATABASE_SSL: true,
    });

    expect(options).toEqual({
      type: 'mysql',
      url: validDatabaseUrl,
      synchronize: false,
      ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    });
  });

  it('omits ssl when DATABASE_SSL is false', () => {
    const options = buildDatabaseOptions({
      DATABASE_URL: validDatabaseUrl,
      DATABASE_SSL: false,
    });

    expect(options).not.toHaveProperty('ssl');
    expect(options.url).toBe(validDatabaseUrl);
  });

  it.each([true, false])(
    'always sets synchronize to false (DATABASE_SSL=%s)',
    (databaseSsl) => {
      const options = buildDatabaseOptions({
        DATABASE_URL: validDatabaseUrl,
        DATABASE_SSL: databaseSsl,
      });

      expect(options.synchronize).toBe(false);
    },
  );
});
