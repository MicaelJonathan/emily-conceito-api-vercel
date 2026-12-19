import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { AuthModule } from '../auth/auth.module.js';
import { ErrorsModule } from '../common/errors/errors.module.js';
import { SerializationModule } from '../common/serialization/serialization.module.js';
import { setupSwagger } from '../common/swagger/swagger.setup.js';
import { User } from '../users/entities/user.entity.js';
import { UserRole } from '../users/user-role.enum.js';
import { UsersService } from '../users/users.service.js';
import { CategoriesModule } from './categories.module.js';
import { Category } from './entities/category.entity.js';

const testJwtSecret = 'integration-test-jwt-secret-with-32-plus-chars';

describe('CategoriesModule integration', () => {
  let app: INestApplication<Server>;
  let adminToken: string;
  let customerToken: string;

  const storedCategories: Category[] = [];
  const linkedCategoryIds = new Set<string>();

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

  const categoriesRepoMock = {
    find: vi.fn(async () =>
      [...storedCategories].sort((a, b) => a.name.localeCompare(b.name)),
    ),
    findOneBy: vi.fn(async (where: Partial<Category>) => {
      if (where.id !== undefined) {
        return storedCategories.find((c) => c.id === where.id) ?? null;
      }
      if (where.slug !== undefined) {
        return storedCategories.find((c) => c.slug === where.slug) ?? null;
      }
      return null;
    }),
    create: vi.fn((data: Partial<Category>): Category => ({
      id: randomUUID(),
      name: data.name ?? '',
      slug: data.slug ?? '',
      createdAt: new Date('2026-12-18T10:00:00.000Z'),
      updatedAt: new Date('2026-12-18T10:00:00.000Z'),
    })),
    save: vi.fn(async (category: Category): Promise<Category> => {
      const idx = storedCategories.findIndex((c) => c.id === category.id);
      if (idx >= 0) {
        const updated = Object.assign(new Category(), category, {
          updatedAt: new Date(),
        });
        storedCategories[idx] = updated;
        return updated;
      }
      storedCategories.push(category);
      return category;
    }),
    query: vi.fn(async (_sql: string, params: [string]) =>
      linkedCategoryIds.has(params[0]) ? [{ '1': 1 }] : [],
    ),
    remove: vi.fn(async (category: Category) => {
      const idx = storedCategories.findIndex((c) => c.id === category.id);
      if (idx >= 0) storedCategories.splice(idx, 1);
    }),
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
        CategoriesModule,
      ],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue({})
      .overrideProvider(getRepositoryToken(Category))
      .useValue(categoriesRepoMock)
      .overrideProvider(UsersService)
      .useValue({
        findById: vi.fn(async (id: string) => {
          if (id === adminUser.id) return adminUser;
          if (id === customerUser.id) return customerUser;
          return null;
        }),
      })
      .compile();

    const jwtService = moduleRef.get(JwtService);
    adminToken = await jwtService.signAsync({ sub: adminUser.id });
    customerToken = await jwtService.signAsync({ sub: customerUser.id });

    app = moduleRef.createNestApplication({ logger: false });
    setupSwagger(app);
    await app.init();
  });

  beforeEach(() => {
    storedCategories.length = 0;
    linkedCategoryIds.clear();
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists categories publicly ordered by name', async () => {
    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Vestidos' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Acessórios' })
      .expect(201);

    const res = await request(app.getHttpServer()).get('/categories');

    expect(res.status).toBe(200);
    expect(res.body.map((c: { slug: string }) => c.slug)).toEqual([
      'acessorios',
      'vestidos',
    ]);
  });

  it('enforces 401 and 403 on category mutations', async () => {
    await request(app.getHttpServer())
      .post('/categories')
      .send({ name: 'Perfumes' })
      .expect(401);

    const forbidden = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Perfumes' });

    expect(forbidden.status).toBe(403);
    expect(forbidden.body.errors[0].code).toBe('FORBIDDEN');
  });

  it('returns 409 CATEGORY_SLUG_ALREADY_EXISTS on duplicate slug', async () => {
    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Perfumes' })
      .expect(201);

    const dup = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Perfumes Importados', slug: 'perfumes' });

    expect(dup.status).toBe(409);
    expect(dup.body.errors).toEqual([
      expect.objectContaining({
        field: 'slug',
        code: 'CATEGORY_SLUG_ALREADY_EXISTS',
      }),
    ]);
  });

  it('updates and deletes categories, blocking delete when in use', async () => {
    const created = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Maquiagem' })
      .expect(201);

    const categoryId = created.body.id as string;

    const updated = await request(app.getHttpServer())
      .patch(`/categories/${categoryId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Maquiagens', slug: 'maquiagens' })
      .expect(200);

    expect(updated.body.name).toBe('Maquiagens');
    expect(updated.body.slug).toBe('maquiagens');

    linkedCategoryIds.add(categoryId);
    const inUse = await request(app.getHttpServer())
      .delete(`/categories/${categoryId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(inUse.status).toBe(409);
    expect(inUse.body.errors[0].code).toBe('CATEGORY_IN_USE');

    linkedCategoryIds.delete(categoryId);
    await request(app.getHttpServer())
      .delete(`/categories/${categoryId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);
  });
});
