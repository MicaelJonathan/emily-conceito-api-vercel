import { randomUUID } from 'node:crypto';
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
const categoryAId = '11111111-1111-4111-8111-111111111111';
const categoryBId = '22222222-2222-4222-8222-222222222222';
const missingCategoryId = '99999999-9999-4999-8999-999999999999';
const cloudinaryUrl1 =
  'https://res.cloudinary.com/emily-conceito/image/upload/v1/emily-conceito/products/img1.jpg';
const cloudinaryUrl2 =
  'https://res.cloudinary.com/emily-conceito/image/upload/v1/emily-conceito/products/img2.jpg';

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

describe('ProductsModule integration', () => {
  let app: INestApplication<Server>;
  let adminToken: string;
  let customerToken: string;

  const categoriesStore: Category[] = [];
  const productsStore: Product[] = [];
  const imagesStore: ProductImage[] = [];
  const variantsStore: ProductVariant[] = [];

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

  function cloneImage(img: ProductImage): ProductImage {
    return Object.assign(new ProductImage(), img);
  }

  function cloneVariant(variant: ProductVariant): ProductVariant {
    return Object.assign(new ProductVariant(), variant);
  }

  function hydrateProduct(product: Product): Product {
    return Object.assign(new Product(), product, {
      categories: [...product.categories],
      images: imagesStore
        .filter((img) => img.productId === product.id)
        .map(cloneImage),
      variants: variantsStore
        .filter((v) => v.productId === product.id)
        .map(cloneVariant),
    });
  }

  const fakeManager = {
    findBy: vi.fn(
      async (entityClass: unknown, where: Record<string, unknown>) => {
        if (entityClass === Category) {
          const ids = extractInValues(where.id as string);
          return categoriesStore.filter((c) => ids.includes(c.id));
        }
        if (entityClass === ProductVariant) {
          const skus = extractInValues(where.sku as string);
          return variantsStore.filter((v) => skus.includes(v.sku));
        }
        return [];
      },
    ),
    findOneBy: vi.fn(
      async (entityClass: unknown, where: Record<string, unknown>) => {
        if (entityClass === Product) {
          if (where.slug !== undefined) {
            return productsStore.find((p) => p.slug === where.slug) ?? null;
          }
          if (where.id !== undefined) {
            return productsStore.find((p) => p.id === where.id) ?? null;
          }
        }
        return null;
      },
    ),
    findOne: vi.fn(
      async (
        entityClass: unknown,
        options: { where: { id?: string } },
      ) => {
        if (entityClass === Product && options.where.id) {
          const found = productsStore.find((p) => p.id === options.where.id);
          return found ? hydrateProduct(found) : null;
        }
        return null;
      },
    ),
    create: vi.fn((entityClass: unknown, data: Record<string, unknown>) => {
      const now = new Date('2026-12-18T12:00:00.000Z');
      if (entityClass === Product) {
        return {
          id: randomUUID(),
          createdAt: now,
          updatedAt: now,
          images: [],
          variants: [],
          ...data,
        };
      }
      if (entityClass === ProductImage) {
        return {
          id: randomUUID(),
          createdAt: now,
          ...data,
        };
      }
      if (entityClass === ProductVariant) {
        return {
          id: randomUUID(),
          createdAt: now,
          updatedAt: now,
          ...data,
        };
      }
      return { ...data };
    }),
    save: vi.fn(async (entityClass: unknown, payload: unknown) => {
      if (entityClass === Product) {
        const product = payload as Product;
        const idx = productsStore.findIndex((p) => p.id === product.id);
        if (idx >= 0) {
          const updated = Object.assign(new Product(), product, {
            updatedAt: new Date(),
          });
          productsStore[idx] = updated;
          return updated;
        }
        productsStore.push(product);
        return product;
      }
      if (entityClass === ProductImage) {
        const items = Array.isArray(payload) ? payload : [payload];
        for (const item of items as ProductImage[]) {
          imagesStore.push(item);
        }
        return payload;
      }
      if (entityClass === ProductVariant) {
        const items = Array.isArray(payload) ? payload : [payload];
        for (const item of items as ProductVariant[]) {
          const idx = variantsStore.findIndex((v) => v.id === item.id);
          if (idx >= 0) {
            variantsStore[idx] = Object.assign(new ProductVariant(), item, {
              updatedAt: new Date(),
            });
          } else {
            variantsStore.push(item);
          }
        }
        return payload;
      }
      return payload;
    }),
    delete: vi.fn(
      async (entityClass: unknown, criteria: { productId?: string }) => {
        if (entityClass === ProductImage && criteria.productId) {
          for (let i = imagesStore.length - 1; i >= 0; i--) {
            if (imagesStore[i].productId === criteria.productId) {
              imagesStore.splice(i, 1);
            }
          }
        }
      },
    ),
    remove: vi.fn(async (entityClass: unknown, items: ProductVariant[]) => {
      if (entityClass === ProductVariant) {
        const idsToRemove = new Set(items.map((v) => v.id));
        for (let i = variantsStore.length - 1; i >= 0; i--) {
          if (idsToRemove.has(variantsStore[i].id)) {
            variantsStore.splice(i, 1);
          }
        }
      }
    }),
  };

  const productsRepoMock = {
    findOneBy: vi.fn(async (where: { id?: string }) =>
      productsStore.find((p) => p.id === where.id) ?? null,
    ),
    save: vi.fn(async (product: Product) => {
      const idx = productsStore.findIndex((p) => p.id === product.id);
      if (idx >= 0) {
        const updated = Object.assign(new Product(), product, {
          updatedAt: new Date(),
        });
        productsStore[idx] = updated;
        return updated;
      }
      productsStore.push(product);
      return product;
    }),
  };

  const dataSourceMock = {
    transaction: vi.fn(async <T>(cb: (manager: unknown) => Promise<T>) => {
      const productsSnapshot = productsStore.map((p) =>
        Object.assign(new Product(), p, {
          categories: [...p.categories],
        }),
      );
      const imagesSnapshot = imagesStore.map(cloneImage);
      const variantsSnapshot = variantsStore.map(cloneVariant);
      try {
        return await cb(fakeManager);
      } catch (error) {
        productsStore.splice(0, productsStore.length, ...productsSnapshot);
        imagesStore.splice(0, imagesStore.length, ...imagesSnapshot);
        variantsStore.splice(0, variantsStore.length, ...variantsSnapshot);
        throw error;
      }
    }),
  };

  const baseDraftPayload = {
    name: 'Vestido Midi',
    description: '**Vestido midi** em viscose.',
    brand: 'Emily Conceito',
    categoryIds: [categoryAId, categoryBId],
    images: [cloudinaryUrl1, cloudinaryUrl2],
    variants: [
      {
        sku: 'VM-PRETO-M',
        color: 'Preto',
        size: 'M',
        price: 24990,
        compareAtPrice: 29990,
        costPrice: 12000,
        stock: 5,
      },
      {
        sku: 'VM-PRETO-G',
        color: 'Preto',
        size: 'G',
        price: 24990,
        stock: 2,
      },
    ],
  };

  beforeAll(async () => {
    @Global()
    @Module({
      providers: [{ provide: DataSource, useValue: dataSourceMock }],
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
    categoriesStore.splice(
      0,
      categoriesStore.length,
      {
        id: categoryAId,
        name: 'Vestidos',
        slug: 'vestidos',
        createdAt: new Date('2026-12-18T10:00:00.000Z'),
        updatedAt: new Date('2026-12-18T10:00:00.000Z'),
      },
      {
        id: categoryBId,
        name: 'Novidades',
        slug: 'novidades',
        createdAt: new Date('2026-12-18T10:00:00.000Z'),
        updatedAt: new Date('2026-12-18T10:00:00.000Z'),
      },
    );
    productsStore.length = 0;
    imagesStore.length = 0;
    variantsStore.length = 0;
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 401 without token and 403 for non-admin users', async () => {
    await request(app.getHttpServer())
      .post('/products')
      .send(baseDraftPayload)
      .expect(401);

    const forbidden = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(baseDraftPayload);

    expect(forbidden.status).toBe(403);
    expect(forbidden.body.errors[0].code).toBe('FORBIDDEN');
  });

  it('creates a draft product with auto-generated slug, strips unknown fields, and preserves image order', async () => {
    const res = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseDraftPayload,
        id: '00000000-0000-4000-8000-000000000000',
        createdAt: '2020-01-01T00:00:00.000Z',
        injected: 'should-be-stripped',
      });

    expect(res.status).toBe(201);
    expect(res.body.id).not.toBe('00000000-0000-4000-8000-000000000000');
    expect(res.body.injected).toBeUndefined();
    expect(res.body.slug).toBe('vestido-midi');
    expect(res.body.status).toBe(ProductStatus.DRAFT);
    expect(res.body.brand).toBe('Emily Conceito');
    expect(res.body.categories).toHaveLength(2);
    expect(res.body.images).toEqual([
      expect.objectContaining({ url: cloudinaryUrl1, position: 0 }),
      expect.objectContaining({ url: cloudinaryUrl2, position: 1 }),
    ]);
    expect(res.body.variants).toHaveLength(2);
    expect(res.body.variants[0].price).toBe(24990);
    expect(res.body.variants[0].costPrice).toBe(12000);
  });

  it('lists all invalid fields at once in a single 400 response', async () => {
    const res = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'A',
        description: '',
        brand: '',
        categoryIds: [],
        images: ['not-a-url'],
        ncm: '1234',
        variants: [
          {
            sku: 'VM-1',
            color: 'Preto',
            size: 'M',
            price: -100,
            compareAtPrice: -200,
            stock: 1.5,
          },
        ],
      });

    expect(res.status).toBe(400);
    const fields = res.body.errors.map(
      (err: { field: string | null }) => err.field,
    );
    expect(fields).toEqual(
      expect.arrayContaining([
        'name',
        'description',
        'brand',
        'categoryIds',
        'images.0',
        'ncm',
        'variants.0.price',
        'variants.0.stock',
      ]),
    );
  });

  it('rejects non-Cloudinary URLs with 400 IMAGE_URL_NOT_ALLOWED', async () => {
    const res = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseDraftPayload,
        images: ['https://example.com/vestido.jpg'],
      });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([
      expect.objectContaining({
        field: 'images.0',
        code: 'IMAGE_URL_NOT_ALLOWED',
      }),
    ]);
  });

  it('requires fiscal and shipping fields when creating an active product and returns all missing fields at once', async () => {
    const res = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseDraftPayload,
        status: ProductStatus.ACTIVE,
      });

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e: { field: string }) => e.field)).toEqual([
      'ncm',
      'origin',
      'unit',
      'weight',
      'height',
      'width',
      'length',
    ]);
    expect(productsStore).toHaveLength(0);
  });

  it('returns 404 CATEGORY_NOT_FOUND when a categoryId does not exist and saves nothing', async () => {
    const res = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseDraftPayload,
        categoryIds: [categoryAId, missingCategoryId],
      });

    expect(res.status).toBe(404);
    expect(res.body.errors).toEqual([
      expect.objectContaining({
        field: 'categoryIds',
        code: 'CATEGORY_NOT_FOUND',
      }),
    ]);
    expect(productsStore).toHaveLength(0);
  });

  it('returns 409 on duplicate slug or duplicate SKU and saves nothing', async () => {
    await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(baseDraftPayload)
      .expect(201);

    const dupSlug = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseDraftPayload,
        variants: [
          {
            sku: 'VM-OUTRO-P',
            color: 'Branco',
            size: 'P',
            price: 19990,
            stock: 3,
          },
        ],
      });

    expect(dupSlug.status).toBe(409);
    expect(dupSlug.body.errors[0].code).toBe('PRODUCT_SLUG_ALREADY_EXISTS');

    const dupSku = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseDraftPayload,
        name: 'Outro Vestido',
        slug: 'outro-vestido',
      });

    expect(dupSku.status).toBe(409);
    expect(dupSku.body.errors[0].code).toBe('SKU_ALREADY_EXISTS');
    expect(productsStore).toHaveLength(1);
  });

  it('updates any field via PATCH /products/:id, activates the product, and soft-deletes via DELETE /products/:id', async () => {
    const created = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(baseDraftPayload)
      .expect(201);

    const productId = created.body.id as string;
    const keptVariantId = created.body.variants[0].id as string;

    const patched = await request(app.getHttpServer())
      .patch(`/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        brand: 'Sephora',
        status: ProductStatus.ACTIVE,
        ncm: '62044300',
        origin: ProductOrigin.NATIONAL,
        unit: ProductUnit.UN,
        cfop: '5102',
        weight: 350,
        height: 10,
        width: 25,
        length: 30,
        categoryIds: [categoryAId],
        images: [cloudinaryUrl2],
        variants: [
          {
            id: keptVariantId,
            sku: 'VM-PRETO-M',
            color: 'Preto',
            size: 'M',
            price: 21990,
            compareAtPrice: 24990,
            costPrice: 12000,
            stock: 8,
          },
          {
            sku: 'VM-VERMELHO-P',
            color: 'Vermelho',
            size: 'P',
            price: 21990,
            stock: 4,
          },
        ],
      });

    expect(patched.status).toBe(200);
    expect(patched.body.brand).toBe('Sephora');
    expect(patched.body.status).toBe(ProductStatus.ACTIVE);
    expect(patched.body.weight).toBe(350);
    expect(patched.body.categories).toHaveLength(1);
    expect(patched.body.images).toEqual([
      expect.objectContaining({ url: cloudinaryUrl2, position: 0 }),
    ]);
    expect(patched.body.variants).toHaveLength(2);
    expect(
      patched.body.variants.map((v: { sku: string }) => v.sku).sort(),
    ).toEqual(['VM-PRETO-M', 'VM-VERMELHO-P']);

    await request(app.getHttpServer())
      .delete(`/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);

    expect(productsStore[0].status).toBe(ProductStatus.INACTIVE);
  });

  it('documents all categories and products admin endpoints in Swagger JSON', async () => {
    const res = await request(app.getHttpServer()).get('/api-json');

    expect(res.status).toBe(200);
    expect(res.body.paths['/uploads/images']?.post).toBeDefined();
    expect(res.body.paths['/categories']?.get).toBeDefined();
    expect(res.body.paths['/categories']?.post).toBeDefined();
    expect(res.body.paths['/categories/{id}']?.patch).toBeDefined();
    expect(res.body.paths['/categories/{id}']?.delete).toBeDefined();
    expect(res.body.paths['/products']?.post).toBeDefined();
    expect(res.body.paths['/products/{id}']?.patch).toBeDefined();
    expect(res.body.paths['/products/{id}']?.delete).toBeDefined();
  });
});
