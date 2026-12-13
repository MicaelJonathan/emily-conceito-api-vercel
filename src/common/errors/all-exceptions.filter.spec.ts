import { type ArgumentsHost, Logger } from '@nestjs/common';
import type { HttpAdapterHost } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';
import { AllExceptionsFilter } from './all-exceptions.filter.js';
import { ERROR_MESSAGES } from './error-catalog.js';
import { ValidationException } from './exceptions/validation.exception.js';

function createTestHarness(url = '/users?token=secret-query-token', method = 'POST') {
  const reply = vi.fn();
  const request = { body: { password: 'SuperSecretPassword123' } };
  const response = {};

  const httpAdapterHost = {
    httpAdapter: {
      getRequestMethod: vi.fn().mockReturnValue(method),
      getRequestUrl: vi.fn().mockReturnValue(url),
      reply,
    },
  } as unknown as HttpAdapterHost;

  const host = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;

  const filter = new AllExceptionsFilter(httpAdapterHost);

  return { filter, host, reply, response };
}

describe('AllExceptionsFilter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('replies with the standard error response shape and catalog message', () => {
    const warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    const { filter, host, reply, response } = createTestHarness();

    const exception = new ValidationException([
      { field: 'email', code: 'VALIDATION_ERROR' },
      { field: 'cpf', code: 'BAD_REQUEST' },
    ]);

    filter.catch(exception, host);

    expect(reply).toHaveBeenCalledWith(
      response,
      {
        statusCode: 400,
        errors: [
          {
            field: 'email',
            code: 'VALIDATION_ERROR',
            message: ERROR_MESSAGES.VALIDATION_ERROR,
          },
          {
            field: 'cpf',
            code: 'BAD_REQUEST',
            message: ERROR_MESSAGES.BAD_REQUEST,
          },
        ],
      },
      400,
    );

    expect(warnSpy).toHaveBeenCalledTimes(1);
    const loggedText = String(warnSpy.mock.calls[0]?.[0]);
    expect(loggedText).toContain('POST /users -> 400');
    expect(loggedText).not.toContain('secret-query-token');
    expect(loggedText).not.toContain('SuperSecretPassword123');
  });

  it('never leaks stack trace, SQL, file paths, or internal message in a 500 response', () => {
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const { filter, host, reply } = createTestHarness('/orders', 'GET');

    const internalError = new Error(
      'SELECT * FROM users WHERE email = "ana@example.com" at /app/src/secret.ts:42',
    );

    filter.catch(internalError, host);

    const [, body, status] = reply.mock.calls[0]!;
    const serializedBody = JSON.stringify(body);

    expect(status).toBe(500);
    expect(body).toEqual({
      statusCode: 500,
      errors: [
        {
          field: null,
          code: 'INTERNAL_ERROR',
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      ],
    });
    expect(serializedBody).not.toContain('SELECT * FROM users');
    expect(serializedBody).not.toContain('/app/src/secret.ts');
    expect(serializedBody).not.toContain('ana@example.com');
    expect(serializedBody).not.toContain('Error:');
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it('never logs the duplicated value, SQL query, or parameters on a duplicate-key error', () => {
    const warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const { filter, host, reply } = createTestHarness('/auth/register', 'POST');

    const duplicatedEmail = 'sensitive.customer@example.com';
    const duplicatedCpf = '12345678901';
    const driverError = Object.assign(
      new Error(
        `Duplicate entry '${duplicatedEmail}' for key 'users.UQ_users_email'`,
      ),
      { errno: 1062, code: 'ER_DUP_ENTRY' },
    );
    const queryError = new QueryFailedError(
      'INSERT INTO `users` (`email`, `cpf`) VALUES (?, ?)',
      [duplicatedEmail, duplicatedCpf],
      driverError,
    );

    filter.catch(queryError, host);

    const [, body, status] = reply.mock.calls[0]!;
    expect(status).toBe(409);
    expect(body).toEqual({
      statusCode: 409,
      errors: [
        {
          field: 'email',
          code: 'EMAIL_ALREADY_EXISTS',
          message: ERROR_MESSAGES.EMAIL_ALREADY_EXISTS,
        },
      ],
    });
    expect(JSON.stringify(body)).not.toContain(duplicatedEmail);

    const allLogs = JSON.stringify([
      ...warnSpy.mock.calls,
      ...errorSpy.mock.calls,
    ]);
    expect(allLogs).not.toContain(duplicatedEmail);
    expect(allLogs).not.toContain(duplicatedCpf);
    expect(allLogs).not.toContain('INSERT INTO');
  });

  it('logs only driver code and errno (never query, parameters, or message) on a 500 QueryFailedError', () => {
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const { filter, host, reply } = createTestHarness('/users', 'POST');

    const sensitiveEmail = 'private.user@example.com';
    const sensitiveCpf = '98765432100';
    const driverError = Object.assign(
      new Error(`Column error involving '${sensitiveEmail}' and '${sensitiveCpf}'`),
      { errno: 1406, code: 'ER_DATA_TOO_LONG' },
    );
    const queryError = new QueryFailedError(
      'INSERT INTO `users` (`email`, `cpf`) VALUES (?, ?)',
      [sensitiveEmail, sensitiveCpf],
      driverError,
    );

    filter.catch(queryError, host);

    expect(reply.mock.calls[0]?.[2]).toBe(500);
    expect(errorSpy).toHaveBeenCalledTimes(1);

    const allErrorArgs = JSON.stringify(errorSpy.mock.calls);
    expect(allErrorArgs).toContain('ER_DATA_TOO_LONG');
    expect(allErrorArgs).toContain('1406');
    expect(allErrorArgs).not.toContain(sensitiveEmail);
    expect(allErrorArgs).not.toContain(sensitiveCpf);
    expect(allErrorArgs).not.toContain('INSERT INTO');
  });
});
