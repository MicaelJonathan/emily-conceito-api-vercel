import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { ErrorsModule } from '../common/errors/errors.module.js';
import { SerializationModule } from '../common/serialization/serialization.module.js';
import { HealthModule } from './health.module.js';

describe('HealthModule integration', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ErrorsModule, SerializationModule, HealthModule],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(['/', '/health'])('GET %s returns 200 with { status: "ok" }', async (path) => {
    const response = await request(app.getHttpServer()).get(path);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
