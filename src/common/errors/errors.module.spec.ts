import type { Server } from 'node:http';
import { Body, Controller, type INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { z } from 'zod';
import { ERROR_MESSAGES, errorCode } from './error-catalog.js';
import { ErrorsModule } from './errors.module.js';
import { ResourceConflictException } from './exceptions/resource-conflict.exception.js';

const testBodySchema = z.object({
  email: z.email({ error: errorCode('BAD_REQUEST') }),
  cpf: z.string({ error: errorCode('VALIDATION_ERROR') }).length(11, {
    error: errorCode('VALIDATION_ERROR'),
  }),
});

@Controller('test-errors')
class ThrowawayTestController {
  @Post('validate')
  validate(@Body({ schema: testBodySchema }) body: z.infer<typeof testBodySchema>) {
    return body;
  }

  @Post('conflict')
  conflict() {
    throw new ResourceConflictException('EMAIL_ALREADY_EXISTS', 'email');
  }
}

describe('ErrorsModule integration', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ErrorsModule],
      controllers: [ThrowawayTestController],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns the standard 404 format for an unknown route', async () => {
    const response = await request(app.getHttpServer()).get('/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      statusCode: 404,
      errors: [
        {
          field: null,
          code: 'NOT_FOUND',
          message: ERROR_MESSAGES.NOT_FOUND,
        },
      ],
    });
  });

  it('returns all validation errors at once in the standard 400 format', async () => {
    const response = await request(app.getHttpServer())
      .post('/test-errors/validate')
      .send({ email: 'not-an-email', cpf: '123' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      statusCode: 400,
      errors: [
        {
          field: 'email',
          code: 'BAD_REQUEST',
          message: ERROR_MESSAGES.BAD_REQUEST,
        },
        {
          field: 'cpf',
          code: 'VALIDATION_ERROR',
          message: ERROR_MESSAGES.VALIDATION_ERROR,
        },
      ],
    });
  });

  it('returns the standard 409 format for a thrown ResourceConflictException', async () => {
    const response = await request(app.getHttpServer()).post(
      '/test-errors/conflict',
    );

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      statusCode: 409,
      errors: [
        {
          field: 'email',
          code: 'EMAIL_ALREADY_EXISTS',
          message: ERROR_MESSAGES.EMAIL_ALREADY_EXISTS,
        },
      ],
    });
  });
});
