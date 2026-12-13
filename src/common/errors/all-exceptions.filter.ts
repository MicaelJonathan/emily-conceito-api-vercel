import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';
import { ERROR_MESSAGES } from './error-catalog.js';
import type { ErrorResponse } from './error-response.js';
import type { EmilyConceitoException } from './exceptions/emily-conceito.exception.js';
import { toProjectException } from './to-project-exception.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<unknown>();
    const response = ctx.getResponse<unknown>();

    const projectException = toProjectException(exception);
    const statusCode = projectException.getStatus();

    const method = String(httpAdapter.getRequestMethod(request));
    const rawUrl = String(httpAdapter.getRequestUrl(request));
    const path = rawUrl.split('?')[0];

    this.logException(exception, projectException, method, path, statusCode);

    const body: ErrorResponse = {
      statusCode,
      errors: projectException.errors.map(({ field, code }) => ({
        field,
        code,
        message: ERROR_MESSAGES[code],
      })),
    };

    httpAdapter.reply(response, body, statusCode);
  }

  private logException(
    rawException: unknown,
    projectException: EmilyConceitoException,
    method: string,
    path: string,
    statusCode: number,
  ): void {
    if (statusCode < 500) {
      const codes = projectException.errors.map((item) => item.code).join(', ');
      this.logger.warn(`${method} ${path} -> ${statusCode} [${codes}]`);
      return;
    }

    if (rawException instanceof QueryFailedError) {
      const driverError = rawException.driverError as
        | { code?: unknown; errno?: unknown }
        | undefined;
      const driverCode =
        typeof driverError?.code === 'string' ? driverError.code : 'UNKNOWN';
      const driverErrno =
        typeof driverError?.errno === 'number'
          ? String(driverError.errno)
          : 'UNKNOWN';
      const stackFramesOnly = rawException.stack
        ?.split('\n')
        .filter((line) => /^\s*at\s/.test(line))
        .join('\n');

      this.logger.error(
        `${method} ${path} -> ${statusCode} QueryFailedError (code=${driverCode}, errno=${driverErrno})`,
        stackFramesOnly,
      );
      return;
    }

    this.logger.error(
      `${method} ${path} -> ${statusCode}`,
      rawException instanceof Error ? rawException.stack : undefined,
    );
  }
}
