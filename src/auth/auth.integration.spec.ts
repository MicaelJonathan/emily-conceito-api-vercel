import type { Server } from 'node:http';
import { type INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { ERROR_MESSAGES } from '../common/errors/error-catalog.js';
import { ErrorsModule } from '../common/errors/errors.module.js';
import { SerializationModule } from '../common/serialization/serialization.module.js';
import type { User } from '../users/entities/user.entity.js';
import { UserRole } from '../users/user-role.enum.js';
import { UsersModule } from '../users/users.module.js';
import { type CreateUserInput, UsersService } from '../users/users.service.js';
import { AuthModule } from './auth.module.js';
import { PasswordHasherService } from './password-hasher.service.js';

const testJwtSecret = 'integration-test-jwt-secret-with-32-plus-chars';

describe('AuthModule integration', () => {
  let app: INestApplication<Server>;
  let jwtService: JwtService;
  const storedUsers: User[] = [];

  const usersServiceMock = {
    findConflicts: vi.fn(async (email: string, cpf: string) => ({
      emailExists: storedUsers.some((u) => u.email === email),
      cpfExists: storedUsers.some((u) => u.cpf === cpf),
    })),
    create: vi.fn(async (input: CreateUserInput): Promise<User> => {
      const created: User = {
        id: `user-uuid-${storedUsers.length + 1}`,
        name: input.name,
        email: input.email,
        cpf: input.cpf,
        passwordHash: input.passwordHash,
        role: UserRole.CUSTOMER,
        createdAt: new Date('2026-12-13T18:00:00.000Z'),
        updatedAt: new Date('2026-12-13T18:00:00.000Z'),
      };
      storedUsers.push(created);
      return created;
    }),
    findByEmailWithPassword: vi.fn(
      async (email: string): Promise<User | null> =>
        storedUsers.find((u) => u.email === email) ?? null,
    ),
  };

  @Module({
    providers: [{ provide: UsersService, useValue: usersServiceMock }],
    exports: [UsersService],
  })
  class MockUsersModule {}

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              PORT: 3000,
              DATABASE_URL: 'mysql://user:pass@localhost:3306/dbname',
              DATABASE_SSL: true,
              JWT_SECRET: testJwtSecret,
              JWT_EXPIRES_IN: '1h',
            }),
          ],
        }),
        ErrorsModule,
        SerializationModule,
        AuthModule,
      ],
    })
      .overrideModule(UsersModule)
      .useModule(MockUsersModule)
      .overrideProvider(PasswordHasherService)
      .useValue(new PasswordHasherService(4))
      .compile();

    jwtService = moduleRef.get(JwtService);
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });

  beforeEach(() => {
    storedUsers.length = 0;
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /auth/register returns 201 with exact UserResponseDto fields (stripping passwordHash, cpf, and updatedAt)', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: '  Emily Silva  ',
        email: '  Emily@Example.COM ',
        cpf: '529.982.247-25',
        password: 'senha123',
        role: 'admin',
      });

    expect(response.status).toBe(201);
    expect(Object.keys(response.body as Record<string, unknown>).sort()).toEqual([
      'createdAt',
      'email',
      'id',
      'name',
      'role',
    ]);
    expect(response.body).toEqual({
      id: 'user-uuid-1',
      name: 'Emily Silva',
      email: 'emily@example.com',
      role: 'customer',
      createdAt: '2026-12-13T18:00:00.000Z',
    });
  });

  it('POST /auth/register returns 409 listing all conflicting fields', async () => {
    await request(app.getHttpServer()).post('/auth/register').send({
      name: 'Emily Silva',
      email: 'emily@example.com',
      cpf: '529.982.247-25',
      password: 'senha123',
    });

    const duplicate = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Outra Pessoa',
        email: 'EMILY@example.com',
        cpf: '52998224725',
        password: 'outraSenha123',
      });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({
      statusCode: 409,
      errors: [
        {
          field: 'email',
          code: 'EMAIL_ALREADY_EXISTS',
          message: ERROR_MESSAGES.EMAIL_ALREADY_EXISTS,
        },
        {
          field: 'cpf',
          code: 'CPF_ALREADY_EXISTS',
          message: ERROR_MESSAGES.CPF_ALREADY_EXISTS,
        },
      ],
    });
  });

  it('POST /auth/register with invalid body returns 400 with all field errors at once', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'A',
        email: 'invalid-email',
        cpf: '000.000.000-00',
        password: 'short',
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      statusCode: 400,
      errors: [
        {
          field: 'name',
          code: 'NAME_INVALID',
          message: ERROR_MESSAGES.NAME_INVALID,
        },
        {
          field: 'email',
          code: 'EMAIL_INVALID',
          message: ERROR_MESSAGES.EMAIL_INVALID,
        },
        {
          field: 'cpf',
          code: 'CPF_INVALID',
          message: ERROR_MESSAGES.CPF_INVALID,
        },
        {
          field: 'password',
          code: 'PASSWORD_TOO_SHORT',
          message: ERROR_MESSAGES.PASSWORD_TOO_SHORT,
        },
        {
          field: 'password',
          code: 'PASSWORD_REQUIRES_LETTER_AND_NUMBER',
          message: ERROR_MESSAGES.PASSWORD_REQUIRES_LETTER_AND_NUMBER,
        },
      ],
    });
  });

  it('POST /auth/login returns 200 with LoginResponseDto and a JWT whose payload only contains sub (plus iat and exp)', async () => {
    await request(app.getHttpServer()).post('/auth/register').send({
      name: 'Emily Silva',
      email: 'emily@example.com',
      cpf: '529.982.247-25',
      password: 'senha123',
    });

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: '  EMILY@example.com  ',
        password: 'senha123',
      });

    expect(response.status).toBe(200);
    expect(Object.keys(response.body as Record<string, unknown>)).toEqual([
      'accessToken',
    ]);
    expect(typeof response.body.accessToken).toBe('string');

    const payload = await jwtService.verifyAsync<Record<string, unknown>>(
      response.body.accessToken as string,
      { secret: testJwtSecret },
    );

    expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'sub']);
    expect(payload.sub).toBe('user-uuid-1');
  });

  it('POST /auth/login returns 401 INVALID_CREDENTIALS for both wrong password and unknown email', async () => {
    await request(app.getHttpServer()).post('/auth/register').send({
      name: 'Emily Silva',
      email: 'emily@example.com',
      cpf: '529.982.247-25',
      password: 'senha123',
    });

    const wrongPassword = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'emily@example.com',
        password: 'wrongPassword1',
      });

    const unknownEmail = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'unknown@example.com',
        password: 'senha123',
      });

    const expectedBody = {
      statusCode: 401,
      errors: [
        {
          field: null,
          code: 'INVALID_CREDENTIALS',
          message: ERROR_MESSAGES.INVALID_CREDENTIALS,
        },
      ],
    };

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body).toEqual(expectedBody);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(expectedBody);
  });
});
