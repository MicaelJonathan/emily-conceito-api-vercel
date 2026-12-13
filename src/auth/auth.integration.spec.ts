import type { Server } from 'node:http';
import {
  Controller,
  Get,
  type INestApplication,
  SerializeOptions,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { ERROR_MESSAGES } from '../common/errors/error-catalog.js';
import { ErrorsModule } from '../common/errors/errors.module.js';
import { SerializationModule } from '../common/serialization/serialization.module.js';
import { setupSwagger } from '../common/swagger/swagger.setup.js';
import { HealthModule } from '../health/health.module.js';
import {
  type UserResponseDto,
  userResponseSchema,
} from '../users/dto/user.response.dto.js';
import { User } from '../users/entities/user.entity.js';
import { UserRole } from '../users/user-role.enum.js';
import { type CreateUserInput, UsersService } from '../users/users.service.js';
import { AuthModule } from './auth.module.js';
import { Auth } from './decorators/auth.decorator.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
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
    findById: vi.fn(
      async (id: string): Promise<User | null> =>
        storedUsers.find((u) => u.id === id) ?? null,
    ),
  };

  @Controller('admin-probe')
  class AdminProbeController {
    @Get()
    @Auth(UserRole.ADMIN)
    @SerializeOptions({ schema: userResponseSchema })
    probe(@CurrentUser() user: User): UserResponseDto {
      return user;
    }
  }

  @Auth(UserRole.ADMIN)
  @Controller('role-override')
  class RoleOverrideController {
    @Get()
    @Auth()
    @SerializeOptions({ schema: userResponseSchema })
    open(@CurrentUser() user: User): UserResponseDto {
      return user;
    }
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdminProbeController, RoleOverrideController],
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
        HealthModule,
        AuthModule,
      ],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue({})
      .overrideProvider(UsersService)
      .useValue(usersServiceMock)
      .overrideProvider(PasswordHasherService)
      .useValue(new PasswordHasherService(4))
      .compile();

    jwtService = moduleRef.get(JwtService);
    app = moduleRef.createNestApplication({ logger: false });
    setupSwagger(app);
    await app.init();
  });

  beforeEach(() => {
    storedUsers.length = 0;
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app?.close();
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

  it('serves an OpenAPI document with route schemas and Bearer authentication metadata', async () => {
    const uiResponse = await request(app.getHttpServer()).get('/api');
    const response = await request(app.getHttpServer()).get('/api-json');

    expect(uiResponse.status).toBe(200);
    expect(uiResponse.headers['content-type']).toContain('text/html');
    expect(response.status).toBe(200);
    expect(response.body.info).toMatchObject({
      title: 'Emily Conceito API',
      version: '1.0',
    });
    expect(
      response.body.components.securitySchemes['access-token'],
    ).toMatchObject({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });
    expect(response.body.paths['/auth/me'].get).toMatchObject({
      security: [{ 'access-token': [] }],
      description:
        'Click Authorize and paste only the access token, without the "Bearer " prefix. Swagger sends it in the Authorization: Bearer header.',
      responses: {
        '200': {
          description: 'The authenticated public user profile.',
        },
        '401': {
          description: 'The access token is missing, invalid, or expired.',
        },
      },
    });
    expect(
      response.body.paths['/auth/register'].post.requestBody.content[
        'application/json'
      ].schema.properties,
    ).toHaveProperty('email');
    expect(response.body.paths['/health'].get).toBeDefined();
    expect(response.body.paths['/']).toBeUndefined();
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

  async function registerCustomer(): Promise<void> {
    await request(app.getHttpServer()).post('/auth/register').send({
      name: 'Emily Silva',
      email: 'emily@example.com',
      cpf: '529.982.247-25',
      password: 'senha123',
    });
  }

  function authError(statusCode: number, code: keyof typeof ERROR_MESSAGES) {
    return {
      statusCode,
      errors: [
        {
          field: null,
          code,
          message: ERROR_MESSAGES[code],
        },
      ],
    };
  }

  it('GET /auth/me without an Authorization header returns 401 UNAUTHORIZED', async () => {
    const response = await request(app.getHttpServer()).get('/auth/me');

    expect(response.status).toBe(401);
    expect(response.body).toEqual(authError(401, 'UNAUTHORIZED'));
  });

  it('GET /auth/me with a malformed Authorization header returns 401 UNAUTHORIZED', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', 'Basic abc');

    expect(response.status).toBe(401);
    expect(response.body).toEqual(authError(401, 'UNAUTHORIZED'));
  });

  it('GET /auth/me with an expired JWT returns 401 TOKEN_EXPIRED', async () => {
    await registerCustomer();
    const token = await jwtService.signAsync(
      { sub: 'user-uuid-1' },
      { expiresIn: -10 },
    );

    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual(authError(401, 'TOKEN_EXPIRED'));
  });

  it('GET /auth/me with a tampered JWT returns 401 TOKEN_INVALID', async () => {
    await registerCustomer();
    const token = await jwtService.signAsync({ sub: 'user-uuid-1' });
    const tampered = `${token.slice(0, -2)}aa`;

    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${tampered}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual(authError(401, 'TOKEN_INVALID'));
  });

  it('GET /auth/me when the user was deleted returns 401 TOKEN_INVALID', async () => {
    const token = await jwtService.signAsync({ sub: 'deleted-user' });

    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual(authError(401, 'TOKEN_INVALID'));
  });

  it('GET /auth/me with a valid JWT returns 200 with exact UserResponseDto fields', async () => {
    await registerCustomer();
    const login = await request(app.getHttpServer()).post('/auth/login').send({
      email: 'emily@example.com',
      password: 'senha123',
    });

    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken as string}`);

    expect(response.status).toBe(200);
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

  it('restricts an admin route to admins and lets @Auth() on a method relax a class-level admin requirement', async () => {
    await registerCustomer();
    const login = await request(app.getHttpServer()).post('/auth/login').send({
      email: 'emily@example.com',
      password: 'senha123',
    });
    const customerToken = login.body.accessToken as string;

    storedUsers.push({
      id: 'admin-uuid',
      name: 'Admin',
      email: 'admin@example.com',
      cpf: '11144477735',
      passwordHash: 'hash',
      role: UserRole.ADMIN,
      createdAt: new Date('2026-12-13T18:00:00.000Z'),
      updatedAt: new Date('2026-12-13T18:00:00.000Z'),
    });
    const adminToken = await jwtService.signAsync({ sub: 'admin-uuid' });

    const customerOnAdmin = await request(app.getHttpServer())
      .get('/admin-probe')
      .set('Authorization', `Bearer ${customerToken}`);
    const adminOnAdmin = await request(app.getHttpServer())
      .get('/admin-probe')
      .set('Authorization', `Bearer ${adminToken}`);
    const customerOnOverride = await request(app.getHttpServer())
      .get('/role-override')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(customerOnAdmin.status).toBe(403);
    expect(customerOnAdmin.body).toEqual(authError(403, 'FORBIDDEN'));
    expect(adminOnAdmin.status).toBe(200);
    expect(adminOnAdmin.body).toEqual({
      id: 'admin-uuid',
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
      createdAt: '2026-12-13T18:00:00.000Z',
    });
    expect(customerOnOverride.status).toBe(200);
    expect(customerOnOverride.body).toMatchObject({
      id: 'user-uuid-1',
      role: 'customer',
    });
  });
});
