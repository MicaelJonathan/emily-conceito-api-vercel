import type { Server } from 'node:http';
import { PassThrough } from 'node:stream';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  v2 as cloudinary,
  type UploadResponseCallback,
} from 'cloudinary';
import request from 'supertest';
import { AuthModule } from '../auth/auth.module.js';
import { ErrorsModule } from '../common/errors/errors.module.js';
import { SerializationModule } from '../common/serialization/serialization.module.js';
import { setupSwagger } from '../common/swagger/swagger.setup.js';
import { User } from '../users/entities/user.entity.js';
import { UserRole } from '../users/user-role.enum.js';
import { UsersService } from '../users/users.service.js';
import { MAX_IMAGE_SIZE_BYTES } from './cloudinary.service.js';
import { UploadsModule } from './uploads.module.js';

const testJwtSecret = 'integration-test-jwt-secret-with-32-plus-chars';
const validJpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

describe('UploadsModule integration', () => {
  let app: INestApplication<Server>;
  let jwtService: JwtService;
  let adminToken: string;
  let customerToken: string;

  const adminUser: User = {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    name: 'Emily Admin',
    email: 'admin@example.com',
    cpf: '11111111111',
    passwordHash: 'hash',
    role: UserRole.ADMIN,
    createdAt: new Date('2026-12-18T10:00:00.000Z'),
    updatedAt: new Date('2026-12-18T10:00:00.000Z'),
  };

  const customerUser: User = {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    name: 'Maria Customer',
    email: 'customer@example.com',
    cpf: '22222222222',
    passwordHash: 'hash',
    role: UserRole.CUSTOMER,
    createdAt: new Date('2026-12-18T10:00:00.000Z'),
    updatedAt: new Date('2026-12-18T10:00:00.000Z'),
  };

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
              CLOUDINARY_URL: 'cloudinary://key:secret@emily-conceito',
            }),
          ],
        }),
        ErrorsModule,
        SerializationModule,
        AuthModule,
        UploadsModule,
      ],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue({})
      .overrideProvider(UsersService)
      .useValue({
        findById: vi.fn(async (id: string) => {
          if (id === adminUser.id) return adminUser;
          if (id === customerUser.id) return customerUser;
          return null;
        }),
      })
      .compile();

    jwtService = moduleRef.get(JwtService);
    adminToken = await jwtService.signAsync({ sub: adminUser.id });
    customerToken = await jwtService.signAsync({ sub: customerUser.id });

    app = moduleRef.createNestApplication({ logger: false });
    setupSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 401 UNAUTHORIZED when no token is provided', async () => {
    const res = await request(app.getHttpServer())
      .post('/uploads/images')
      .attach('file', validJpegBuffer, {
        filename: 'vestido.jpg',
        contentType: 'image/jpeg',
      });

    expect(res.status).toBe(401);
    expect(res.body.errors[0].code).toBe('UNAUTHORIZED');
  });

  it('returns 403 FORBIDDEN when a customer tries to upload an image', async () => {
    const res = await request(app.getHttpServer())
      .post('/uploads/images')
      .set('Authorization', `Bearer ${customerToken}`)
      .attach('file', validJpegBuffer, {
        filename: 'vestido.jpg',
        contentType: 'image/jpeg',
      });

    expect(res.status).toBe(403);
    expect(res.body.errors[0].code).toBe('FORBIDDEN');
  });

  it('uploads a valid JPEG image for admin and returns 201 with url and publicId', async () => {
    vi.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation(
      ((_options: unknown, callback?: UploadResponseCallback) => {
        const stream = new PassThrough();
        stream.on('finish', () => {
          callback?.(undefined, {
            secure_url:
              'https://res.cloudinary.com/emily-conceito/image/upload/v1/emily-conceito/products/vestido.jpg',
            public_id: 'emily-conceito/products/vestido',
          } as never);
        });
        return stream;
      }) as unknown as typeof cloudinary.uploader.upload_stream,
    );

    const res = await request(app.getHttpServer())
      .post('/uploads/images')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', validJpegBuffer, {
        filename: 'vestido.jpg',
        contentType: 'image/jpeg',
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      url: 'https://res.cloudinary.com/emily-conceito/image/upload/v1/emily-conceito/products/vestido.jpg',
      publicId: 'emily-conceito/products/vestido',
    });
  });

  it('returns 400 IMAGE_FILE_REQUIRED when no file is sent', async () => {
    const res = await request(app.getHttpServer())
      .post('/uploads/images')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([
      expect.objectContaining({ field: 'file', code: 'IMAGE_FILE_REQUIRED' }),
    ]);
  });

  it('returns 400 IMAGE_TYPE_INVALID for unsupported or spoofed files', async () => {
    const res = await request(app.getHttpServer())
      .post('/uploads/images')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from('not-an-image'), {
        filename: 'fake.jpg',
        contentType: 'image/jpeg',
      });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([
      expect.objectContaining({ field: 'file', code: 'IMAGE_TYPE_INVALID' }),
    ]);
  });

  it('returns 400 IMAGE_TOO_LARGE when file exceeds 5 MB', async () => {
    const oversized = Buffer.alloc(MAX_IMAGE_SIZE_BYTES + 1024);
    oversized[0] = 0xff;
    oversized[1] = 0xd8;
    oversized[2] = 0xff;

    const res = await request(app.getHttpServer())
      .post('/uploads/images')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', oversized, {
        filename: 'huge.jpg',
        contentType: 'image/jpeg',
      });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([
      expect.objectContaining({ field: 'file', code: 'IMAGE_TOO_LARGE' }),
    ]);
  });

  it('documents POST /uploads/images in Swagger JSON', async () => {
    const res = await request(app.getHttpServer()).get('/api-json');

    expect(res.status).toBe(200);
    expect(res.body.paths['/uploads/images']?.post).toBeDefined();
  });
});
