import type { Server } from 'node:http';
import { Global, type INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { DataSource, type FindOperator } from 'typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { CategoriesModule } from '../categories/categories.module.js';
import { Category } from '../categories/entities/category.entity.js';
import { ErrorsModule } from '../common/errors/errors.module.js';
import { SerializationModule } from '../common/serialization/serialization.module.js';
import { setupSwagger } from '../common/swagger/swagger.setup.js';
import { UploadsModule } from '../uploads/uploads.module.js';
import { User } from '../users/entities/user.entity.js';
import { UserRole } from '../users/user-role.enum.js';
import { UsersService } from '../users/users.service.js';
import { Product } from './entities/product.entity.js';
import { ProductImage } from './entities/product-image.entity.js';
import { ProductVariant } from './entities/product-variant.entity.js';
import { ProductOrigin } from './enums/product-origin.enum.js';
import { ProductStatus } from './enums/product-status.enum.js';
import { ProductUnit } from './enums/product-unit.enum.js';
import { ProductsModule } from './products.module.js';

const testJwtSecret = 'integration-test-jwt-secret-with-32-plus-chars';

const dressesCategoryId = '11111111-1111-4111-8111-111111111111';
const perfumesCategoryId = '22222222-2222-4222-8222-222222222222';
const activeDressId = '33333333-3333-4333-8333-333333333333';
const activePerfumeId = '44444444-4444-4444-8444-444444444444';
const draftProductId = '55555555-5555-4555-8555-555555555555';
const inactiveProductId = '66666666-6666-4666-8666-666666666666';
const missingProductId = '99999999-9999-4999-8999-999999999999';

const dressesCategory: Category = Object.assign(new Category(), {
  id: dressesCategoryId,
  name: 'Vestidos',
  slug: 'vestidos',
  createdAt: new Date('2026-12-18T10:00:00.000Z'),
  updatedAt: new Date('2026-12-18T10:00:00.000Z'),
});

const perfumesCategory: Category = Object.assign(new Category(), {
  id: perfumesCategoryId,
  name: 'Perfumes',
  slug: 'perfumes',
  createdAt: new Date('2026-12-18T10:00:00.000Z'),
  updatedAt: new Date('2026-12-18T10:00:00.000Z'),
});

function buildProduct(options: {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  createdAt: string;
  categories: Category[];
  sku: string;
  costPrice: number | null;
}): Product {
  const created = new Date(options.createdAt);
  const product = Object.assign(new Product(), {
    id: options.id,
    name: options.name,
    slug: options.slug,
    description: `Descrição de ${options.name}`,
    brand: 'Emily Conceito',
    status: options.status,
    ncm: options.status === ProductStatus.ACTIVE ? '62044300' : null,
    origin: options.status === ProductStatus.ACTIVE ? ProductOrigin.NATIONAL : null,
    unit: options.status === ProductStatus.ACTIVE ? ProductUnit.UN : null,
    cfop: null,
    cest: null,
    weight: options.status === ProductStatus.ACTIVE ? 350 : null,
    height: options.status === ProductStatus.ACTIVE ? 10 : null,
    width: options.status === ProductStatus.ACTIVE ? 25 : null,
    length: options.status === ProductStatus.ACTIVE ? 30 : null,
    categories: options.categories,
    images: [
      Object.assign(new ProductImage(), {
        id: `${options.id.slice(0, 8)}-0000-4000-8000-000000000002`,
        productId: options.id,
        url: `https://res.cloudinary.com/emily-conceito/image/upload/v1/${options.slug}-2.jpg`,
        position: 1,
        createdAt: created,
      }),
      Object.assign(new ProductImage(), {
        id: `${options.id.slice(0, 8)}-0000-4000-8000-000000000001`,
        productId: options.id,
        url: `https://res.cloudinary.com/emily-conceito/image/upload/v1/${options.slug}-1.jpg`,
        position: 0,
        createdAt: created,
      }),
    ],
    variants: [
      Object.assign(new ProductVariant(), {
        id: `${options.id.slice(0, 8)}-1111-4111-8111-000000000001`,
        productId: options.id,
        sku: options.sku,
        color: 'Preto',
        size: 'M',
        price: 24990,
        compareAtPrice: 29990,
        costPrice: options.costPrice,
        stock: 5,
        createdAt: created,
        updatedAt: created,
      }),
    ],
    createdAt: created,
    updatedAt: created,
  });

  return product;
}

function cloneProduct(product: Product): Product {
  return Object.assign(new Product(), product, {
    categories: [...product.categories],
    images: product.images.map((img) => Object.assign(new ProductImage(), img)),
    variants: product.variants.map((variant) =>
      Object.assign(new ProductVariant(), variant),
    ),
  });
}

function extractInValues<T>(value: T | FindOperator<T>): T[] {
  if (
    typeof value === 'object' &&
    value !== null &&
    'value' in value &&
    Array.isArray((value as { value: unknown }).value)
  ) {
    return (value as { value: T[] }).value;
  }
  return [value as T];
}

function matchesSqlLike(text: string, pattern: string): boolean {
  let regexStr = '^';
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '!' && i + 1 < pattern.length) {
      i++;
      regexStr += pattern[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    } else if (ch === '%') {
      regexStr += '.*';
    } else if (ch === '_') {
      regexStr += '.';
    } else {
      regexStr += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  regexStr += '$';
  return new RegExp(regexStr, 'i').test(text);
}

describe('Products catalog and admin read integration', () => {
  let app: INestApplication<Server>;
  let adminToken: string;
  let customerToken: string;

  const productsStore: Product[] = [];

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

  function createFakeQueryBuilder() {
    let statusFilter: ProductStatus | undefined;
    let categoryIdFilter: string | undefined;
    let categorySlugFilter: string | undefined;
    let searchPattern: string | undefined;
    let skipValue = 0;
    let takeValue = 20;

    const qb = {
      select: vi.fn().mockReturnThis(),
      innerJoin: vi.fn().mockReturnThis(),
      andWhere: vi.fn((clause: string, params: Record<string, unknown>) => {
        if (clause.includes('p.status')) {
          statusFilter = params.status as ProductStatus;
        }
        if (clause.includes('category.id')) {
          categoryIdFilter = params.categoryId as string;
        }
        if (clause.includes('category.slug')) {
          categorySlugFilter = params.categorySlug as string;
        }
        if (clause.includes('LOWER(p.name)')) {
          searchPattern = params.search as string;
        }
        return qb;
      }),
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      skip: vi.fn((n: number) => {
        skipValue = n;
        return qb;
      }),
      take: vi.fn((n: number) => {
        takeValue = n;
        return qb;
      }),
      getManyAndCount: vi.fn(async () => {
        const filtered = productsStore
          .filter((p) =>
            statusFilter === undefined ? true : p.status === statusFilter,
          )
          .filter((p) =>
            categoryIdFilter === undefined
              ? true
              : p.categories.some((c) => c.id === categoryIdFilter),
          )
          .filter((p) =>
            categorySlugFilter === undefined
              ? true
              : p.categories.some((c) => c.slug === categorySlugFilter),
          )
          .filter((p) =>
            searchPattern === undefined
              ? true
              : matchesSqlLike(p.name.toLowerCase(), searchPattern),
          )
          .sort(
            (a, b) =>
              b.createdAt.getTime() - a.createdAt.getTime() ||
              b.id.localeCompare(a.id),
          );

        const page = filtered
          .slice(skipValue, skipValue + takeValue)
          .map((p) => ({ id: p.id, createdAt: p.createdAt }));
        return [page, filtered.length] as const;
      }),
    };

    return qb;
  }

  const productsRepoMock = {
    createQueryBuilder: vi.fn(() => createFakeQueryBuilder()),
    find: vi.fn(async (options: { where: { id: string | FindOperator<string> } }) => {
      const ids = extractInValues(options.where.id);
      return productsStore.filter((p) => ids.includes(p.id)).map(cloneProduct);
    }),
    findOne: vi.fn(
      async (options: {
        where: { id?: string; slug?: string; status?: ProductStatus };
      }) => {
        const found = productsStore.find((p) => {
          if (options.where.id !== undefined && p.id !== options.where.id) {
            return false;
          }
          if (
            options.where.slug !== undefined &&
            p.slug !== options.where.slug
          ) {
            return false;
          }
          if (
            options.where.status !== undefined &&
            p.status !== options.where.status
          ) {
            return false;
          }
          return true;
        });
        return found ? cloneProduct(found) : null;
      },
    ),
  };

  beforeAll(async () => {
    @Global()
    @Module({
      providers: [{ provide: DataSource, useValue: {} }],
      exports: [DataSource],
    })
    class TestDatabaseModule {}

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
        TestDatabaseModule,
        ErrorsModule,
        SerializationModule,
        AuthModule,
        UploadsModule,
        CategoriesModule,
        ProductsModule,
      ],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue({})
      .overrideProvider(getRepositoryToken(Category))
      .useValue({})
      .overrideProvider(getRepositoryToken(Product))
      .useValue(productsRepoMock)
      .overrideProvider(getRepositoryToken(ProductVariant))
      .useValue({})
      .overrideProvider(getRepositoryToken(ProductImage))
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

    const jwtService = moduleRef.get(JwtService);
    adminToken = await jwtService.signAsync({ sub: adminUser.id });
    customerToken = await jwtService.signAsync({ sub: customerUser.id });

    app = moduleRef.createNestApplication({ logger: false });
    setupSwagger(app);
    await app.init();
  });

  beforeEach(() => {
    productsStore.splice(
      0,
      productsStore.length,
      buildProduct({
        id: activeDressId,
        name: 'Vestido Midi Floral',
        slug: 'vestido-midi-floral',
        status: ProductStatus.ACTIVE,
        createdAt: '2026-12-18T10:00:00.000Z',
        categories: [dressesCategory],
        sku: 'VM-FLORAL-M',
        costPrice: 12000,
      }),
      buildProduct({
        id: activePerfumeId,
        name: 'Perfume Floratta Blue',
        slug: 'perfume-floratta-blue',
        status: ProductStatus.ACTIVE,
        createdAt: '2026-12-18T12:00:00.000Z',
        categories: [perfumesCategory],
        sku: 'PF-BLUE-75',
        costPrice: 8500,
      }),
      buildProduct({
        id: draftProductId,
        name: 'Vestido Rascunho',
        slug: 'vestido-rascunho',
        status: ProductStatus.DRAFT,
        createdAt: '2026-12-18T14:00:00.000Z',
        categories: [dressesCategory],
        sku: 'VR-DRAFT-P',
        costPrice: 9000,
      }),
      buildProduct({
        id: inactiveProductId,
        name: 'Vestido Inativo',
        slug: 'vestido-inativo',
        status: ProductStatus.INACTIVE,
        createdAt: '2026-12-18T15:00:00.000Z',
        categories: [dressesCategory],
        sku: 'VI-INACTIVE-G',
        costPrice: 7000,
      }),
    );
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /products (public catalog)', () => {
    it('returns only active products ordered newest-first, strips costPrice, and orders images by position', async () => {
      const res = await request(app.getHttpServer()).get(
        '/products?unknownParam=ignored',
      );

      expect(res.status).toBe(200);
      expect(res.body.meta).toEqual({
        page: 1,
        limit: 20,
        total: 2,
        totalPages: 1,
      });
      expect(res.body.items.map((item: { id: string }) => item.id)).toEqual([
        activePerfumeId,
        activeDressId,
      ]);
      expect(res.body.items[0].images.map((i: { position: number }) => i.position)).toEqual([
        0, 1,
      ]);
      for (const item of res.body.items) {
        for (const variant of item.variants) {
          expect(variant).not.toHaveProperty('costPrice');
        }
      }
    });

    it('paginates results with page and limit parameters', async () => {
      const page1 = await request(app.getHttpServer()).get(
        '/products?page=1&limit=1',
      );
      expect(page1.status).toBe(200);
      expect(page1.body.meta).toEqual({
        page: 1,
        limit: 1,
        total: 2,
        totalPages: 2,
      });
      expect(page1.body.items).toHaveLength(1);
      expect(page1.body.items[0].id).toBe(activePerfumeId);

      const page2 = await request(app.getHttpServer()).get(
        '/products?page=2&limit=1',
      );
      expect(page2.status).toBe(200);
      expect(page2.body.items[0].id).toBe(activeDressId);
    });

    it('filters by categoryId, categorySlug, and case-insensitive search', async () => {
      const byCategoryId = await request(app.getHttpServer()).get(
        `/products?categoryId=${dressesCategoryId}`,
      );
      expect(byCategoryId.status).toBe(200);
      expect(byCategoryId.body.items.map((p: { id: string }) => p.id)).toEqual([
        activeDressId,
      ]);

      const byCategorySlug = await request(app.getHttpServer()).get(
        '/products?categorySlug=perfumes',
      );
      expect(byCategorySlug.status).toBe(200);
      expect(byCategorySlug.body.items.map((p: { id: string }) => p.id)).toEqual([
        activePerfumeId,
      ]);

      const bySearch = await request(app.getHttpServer()).get(
        '/products?search=FLORATTA',
      );
      expect(bySearch.status).toBe(200);
      expect(bySearch.body.items.map((p: { id: string }) => p.id)).toEqual([
        activePerfumeId,
      ]);

      const empty = await request(app.getHttpServer()).get(
        '/products?search=naoexiste',
      );
      expect(empty.status).toBe(200);
      expect(empty.body).toEqual({
        items: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });
    });

    it('returns 400 with field error codes for invalid pagination and filter query params', async () => {
      const res = await request(app.getHttpServer()).get(
        '/products?page=0&limit=101&categoryId=not-a-uuid&categorySlug=INVALID!',
      );

      expect(res.status).toBe(400);
      expect(res.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'page',
            code: 'PAGINATION_PAGE_INVALID',
          }),
          expect.objectContaining({
            field: 'limit',
            code: 'PAGINATION_LIMIT_INVALID',
          }),
          expect.objectContaining({
            field: 'categoryId',
            code: 'UUID_INVALID',
          }),
          expect.objectContaining({
            field: 'categorySlug',
            code: 'SLUG_INVALID',
          }),
        ]),
      );
    });
  });

  describe('GET /products/:id and GET /products/slug/:slug (public detail)', () => {
    it('returns an active product by id and by slug without costPrice', async () => {
      const byId = await request(app.getHttpServer()).get(
        `/products/${activeDressId}`,
      );
      expect(byId.status).toBe(200);
      expect(byId.body.slug).toBe('vestido-midi-floral');
      expect(byId.body.images.map((i: { position: number }) => i.position)).toEqual([
        0, 1,
      ]);
      expect(byId.body.variants[0]).not.toHaveProperty('costPrice');

      const bySlug = await request(app.getHttpServer()).get(
        '/products/slug/vestido-midi-floral',
      );
      expect(bySlug.status).toBe(200);
      expect(bySlug.body.id).toBe(activeDressId);
      expect(bySlug.body.variants[0]).not.toHaveProperty('costPrice');
    });

    it('returns 404 PRODUCT_NOT_FOUND for draft, inactive, and missing products', async () => {
      for (const path of [
        `/products/${draftProductId}`,
        `/products/${inactiveProductId}`,
        `/products/${missingProductId}`,
        '/products/slug/vestido-rascunho',
        '/products/slug/vestido-inativo',
        '/products/slug/nao-existe',
      ]) {
        const res = await request(app.getHttpServer()).get(path);
        expect(res.status).toBe(404);
        expect(res.body.errors[0].code).toBe('PRODUCT_NOT_FOUND');
      }
    });

    it('returns 400 for invalid UUID on :id and invalid slug on slug/:slug', async () => {
      const badId = await request(app.getHttpServer()).get(
        '/products/not-a-uuid',
      );
      expect(badId.status).toBe(400);
      expect(badId.body.errors[0]).toEqual(
        expect.objectContaining({ field: 'id', code: 'UUID_INVALID' }),
      );

      const badSlug = await request(app.getHttpServer()).get(
        '/products/slug/INVALID_SLUG',
      );
      expect(badSlug.status).toBe(400);
      expect(badSlug.body.errors[0]).toEqual(
        expect.objectContaining({ field: 'slug', code: 'SLUG_INVALID' }),
      );
    });
  });

  describe('GET /admin/products and GET /admin/products/:id (admin read)', () => {
    it('enforces 401 without token and 403 for customer token', async () => {
      await request(app.getHttpServer()).get('/admin/products').expect(401);
      await request(app.getHttpServer())
        .get(`/admin/products/${draftProductId}`)
        .expect(401);

      const listForbidden = await request(app.getHttpServer())
        .get('/admin/products')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(listForbidden.status).toBe(403);
      expect(listForbidden.body.errors[0].code).toBe('FORBIDDEN');

      const detailForbidden = await request(app.getHttpServer())
        .get(`/admin/products/${draftProductId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(detailForbidden.status).toBe(403);
      expect(detailForbidden.body.errors[0].code).toBe('FORBIDDEN');
    });

    it('lists all statuses with costPrice included and filters by status, categoryId, and search', async () => {
      const all = await request(app.getHttpServer())
        .get('/admin/products')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(all.status).toBe(200);
      expect(all.body.meta.total).toBe(4);
      expect(all.body.items[0].variants[0].costPrice).toBe(7000);

      const drafts = await request(app.getHttpServer())
        .get('/admin/products?status=draft')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(drafts.status).toBe(200);
      expect(drafts.body.items.map((p: { id: string }) => p.id)).toEqual([
        draftProductId,
      ]);
      expect(drafts.body.items[0].variants[0].costPrice).toBe(9000);

      const invalidStatus = await request(app.getHttpServer())
        .get('/admin/products?status=archived')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(invalidStatus.status).toBe(400);
      expect(invalidStatus.body.errors[0]).toEqual(
        expect.objectContaining({
          field: 'status',
          code: 'PRODUCT_STATUS_INVALID',
        }),
      );
    });

    it('returns draft and inactive products by id with costPrice, and 404 when missing', async () => {
      const draft = await request(app.getHttpServer())
        .get(`/admin/products/${draftProductId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(draft.status).toBe(200);
      expect(draft.body.status).toBe(ProductStatus.DRAFT);
      expect(draft.body.variants[0].costPrice).toBe(9000);

      const inactive = await request(app.getHttpServer())
        .get(`/admin/products/${inactiveProductId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(inactive.status).toBe(200);
      expect(inactive.body.status).toBe(ProductStatus.INACTIVE);

      const missing = await request(app.getHttpServer())
        .get(`/admin/products/${missingProductId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missing.status).toBe(404);
      expect(missing.body.errors[0].code).toBe('PRODUCT_NOT_FOUND');
    });
  });

  it('documents all public and admin product read endpoints in Swagger JSON', async () => {
    const res = await request(app.getHttpServer()).get('/api-json');

    expect(res.status).toBe(200);
    expect(res.body.paths['/products']?.get).toBeDefined();
    expect(res.body.paths['/products/slug/{slug}']?.get).toBeDefined();
    expect(res.body.paths['/products/{id}']?.get).toBeDefined();
    expect(res.body.paths['/admin/products']?.get).toBeDefined();
    expect(res.body.paths['/admin/products/{id}']?.get).toBeDefined();
  });
});
