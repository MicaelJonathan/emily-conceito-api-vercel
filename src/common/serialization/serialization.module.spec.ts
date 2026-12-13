import type { Server } from 'node:http';
import {
  Controller,
  Get,
  type INestApplication,
  SerializeOptions,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { z } from 'zod';
import { ERROR_MESSAGES } from '../errors/error-catalog.js';
import { ErrorsModule } from '../errors/errors.module.js';
import { SerializationModule } from './serialization.module.js';

const testItemResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
});

@Controller('test-serialization')
class ThrowawaySerializationController {
  @Get('valid')
  @SerializeOptions({ schema: testItemResponseSchema })
  getValid() {
    return {
      id: 'item-1',
      name: 'Dress',
      secretInternalField: 'never-sent',
    };
  }

  @Get('invalid')
  @SerializeOptions({ schema: testItemResponseSchema })
  getInvalid() {
    return {
      secretInternalField: 'sensitive-leak-candidate',
    };
  }
}

describe('SerializationModule integration', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ErrorsModule, SerializationModule],
      controllers: [ThrowawaySerializationController],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('strips fields not declared in the response DTO schema', async () => {
    const response = await request(app.getHttpServer()).get(
      '/test-serialization/valid',
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: 'item-1', name: 'Dress' });
    expect(response.body).not.toHaveProperty('secretInternalField');
  });

  it('returns 500 INTERNAL_ERROR without leaking the payload when serialization fails', async () => {
    const response = await request(app.getHttpServer()).get(
      '/test-serialization/invalid',
    );

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      statusCode: 500,
      errors: [
        {
          field: null,
          code: 'INTERNAL_ERROR',
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      ],
    });
    expect(JSON.stringify(response.body)).not.toContain(
      'sensitive-leak-candidate',
    );
  });
});
