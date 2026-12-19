import type { DataSource, EntityManager, Repository } from 'typeorm';
import { Category } from '../categories/entities/category.entity.js';
import { ResourceConflictException } from '../common/errors/exceptions/resource-conflict.exception.js';
import { ResourceNotFoundException } from '../common/errors/exceptions/resource-not-found.exception.js';
import { ValidationException } from '../common/errors/exceptions/validation.exception.js';
import type { CloudinaryService } from '../uploads/cloudinary.service.js';
import type { CreateProductRequestDto } from './dto/create-product.request.dto.js';
import { Product } from './entities/product.entity.js';
import { ProductImage } from './entities/product-image.entity.js';
import { ProductVariant } from './entities/product-variant.entity.js';
import { ProductOrigin } from './enums/product-origin.enum.js';
import { ProductStatus } from './enums/product-status.enum.js';
import { ProductUnit } from './enums/product-unit.enum.js';
import { ProductsService } from './products.service.js';

const categoryId = '11111111-1111-4111-8111-111111111111';
const productId = '22222222-2222-4222-8222-222222222222';
const variantId = '33333333-3333-4333-8333-333333333333';
const validCloudinaryImage =
  'https://res.cloudinary.com/emily-conceito/image/upload/v1/emily-conceito/products/vestido.jpg';

function makeCategory(id = categoryId): Category {
  return {
    id,
    name: 'Vestidos',
    slug: 'vestidos',
    createdAt: new Date('2026-12-18T10:00:00.000Z'),
    updatedAt: new Date('2026-12-18T10:00:00.000Z'),
  };
}

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: productId,
    name: 'Vestido Midi',
    slug: 'vestido-midi',
    description: 'Vestido midi em tecido leve.',
    brand: 'Emily Conceito',
    status: ProductStatus.DRAFT,
    ncm: null,
    origin: null,
    unit: null,
    cfop: null,
    cest: null,
    weight: null,
    height: null,
    width: null,
    length: null,
    categories: [makeCategory()],
    images: [
      {
        id: '44444444-4444-4444-8444-444444444444',
        productId,
        url: validCloudinaryImage,
        position: 0,
        product: {} as Product,
        createdAt: new Date('2026-12-18T10:00:00.000Z'),
      },
    ],
    variants: [
      {
        id: variantId,
        productId,
        sku: 'VM-PRETO-M',
        color: 'Preto',
        size: 'M',
        price: 24990,
        compareAtPrice: null,
        costPrice: 12000,
        stock: 5,
        product: {} as Product,
        createdAt: new Date('2026-12-18T10:00:00.000Z'),
        updatedAt: new Date('2026-12-18T10:00:00.000Z'),
      },
    ],
    createdAt: new Date('2026-12-18T10:00:00.000Z'),
    updatedAt: new Date('2026-12-18T10:00:00.000Z'),
    ...overrides,
  };
}

function makeCreateDto(
  overrides: Partial<CreateProductRequestDto> = {},
): CreateProductRequestDto {
  return {
    name: 'Vestido Midi',
    description: 'Vestido midi em tecido leve.',
    brand: 'Emily Conceito',
    categoryIds: [categoryId],
    images: [validCloudinaryImage],
    variants: [
      {
        sku: 'VM-PRETO-M',
        color: 'Preto',
        size: 'M',
        price: 24990,
        costPrice: 12000,
        stock: 5,
      },
    ],
    ...overrides,
  };
}

describe('ProductsService', () => {
  let service: ProductsService;
  let productsRepoMock: {
    findOneBy: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    createQueryBuilder: ReturnType<typeof vi.fn>;
  };
  let qbMock: {
    select: ReturnType<typeof vi.fn>;
    innerJoin: ReturnType<typeof vi.fn>;
    andWhere: ReturnType<typeof vi.fn>;
    orderBy: ReturnType<typeof vi.fn>;
    addOrderBy: ReturnType<typeof vi.fn>;
    skip: ReturnType<typeof vi.fn>;
    take: ReturnType<typeof vi.fn>;
    getManyAndCount: ReturnType<typeof vi.fn>;
  };
  let managerMock: {
    findBy: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    findOneBy: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let cloudinaryServiceMock: {
    isAllowedImageUrl: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    qbMock = {
      select: vi.fn().mockReturnThis(),
      innerJoin: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getManyAndCount: vi.fn(async () => [[], 0]),
    };

    productsRepoMock = {
      findOneBy: vi.fn(),
      findOne: vi.fn(),
      find: vi.fn(async () => []),
      save: vi.fn(async (entity: Product) => entity),
      createQueryBuilder: vi.fn(() => qbMock),
    };

    managerMock = {
      findBy: vi.fn(),
      findOne: vi.fn(),
      findOneBy: vi.fn(),
      create: vi.fn((_entity: unknown, data: Record<string, unknown>) => ({
        ...data,
      })),
      save: vi.fn(async (entityClass: unknown, data: unknown) => {
        if (entityClass === Product) {
          return { ...(data as Record<string, unknown>), id: productId };
        }
        return data;
      }),
      remove: vi.fn(async () => undefined),
      delete: vi.fn(async () => undefined),
    };

    const dataSourceMock = {
      transaction: vi.fn(
        async <T>(callback: (manager: EntityManager) => Promise<T>) =>
          callback(managerMock as unknown as EntityManager),
      ),
    };

    cloudinaryServiceMock = {
      isAllowedImageUrl: vi.fn((url: string) =>
        url.startsWith('https://res.cloudinary.com/emily-conceito/'),
      ),
    };

    service = new ProductsService(
      productsRepoMock as unknown as Repository<Product>,
      dataSourceMock as unknown as DataSource,
      cloudinaryServiceMock as unknown as CloudinaryService,
    );
  });

  describe('create', () => {
    it('creates a draft product with auto-generated slug and sorted images', async () => {
      const created = makeProduct({
        images: [
          {
            id: 'img-2',
            productId,
            url: `${validCloudinaryImage}?2`,
            position: 1,
            product: {} as Product,
            createdAt: new Date(),
          },
          {
            id: 'img-1',
            productId,
            url: validCloudinaryImage,
            position: 0,
            product: {} as Product,
            createdAt: new Date(),
          },
        ],
      });

      managerMock.findBy.mockImplementation(async (entityClass: unknown) => {
        if (entityClass === Category) return [makeCategory()];
        if (entityClass === ProductVariant) return [];
        return [];
      });
      managerMock.findOneBy.mockResolvedValue(null);
      managerMock.findOne.mockResolvedValue(created);

      const result = await service.create(makeCreateDto());

      expect(result.status).toBe(ProductStatus.DRAFT);
      expect(result.slug).toBe('vestido-midi');
      expect(result.images.map((img) => img.position)).toEqual([0, 1]);
      expect(managerMock.save).toHaveBeenCalledWith(
        Product,
        expect.objectContaining({
          slug: 'vestido-midi',
          status: ProductStatus.DRAFT,
        }),
      );
      expect(managerMock.save).toHaveBeenCalledWith(
        ProductImage,
        expect.arrayContaining([expect.objectContaining({ position: 0 })]),
      );
    });

    it('rejects non-Cloudinary image URLs with IMAGE_URL_NOT_ALLOWED', async () => {
      try {
        await service.create(
          makeCreateDto({
            images: ['https://example.com/photo.jpg'],
          }),
        );
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationException);
        expect((error as ValidationException).errors).toEqual([
          { field: 'images.0', code: 'IMAGE_URL_NOT_ALLOWED' },
        ]);
      }
    });

    it('lists every missing fiscal and shipping field at once when creating active product', async () => {
      try {
        await service.create(makeCreateDto({ status: ProductStatus.ACTIVE }));
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationException);
        expect((error as ValidationException).errors).toEqual([
          { field: 'ncm', code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED' },
          { field: 'origin', code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED' },
          { field: 'unit', code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED' },
          { field: 'weight', code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED' },
          { field: 'height', code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED' },
          { field: 'width', code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED' },
          { field: 'length', code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED' },
        ]);
      }
    });

    it('throws SKU_ALREADY_EXISTS when duplicate SKUs appear in the same payload', async () => {
      try {
        await service.create(
          makeCreateDto({
            variants: [
              {
                sku: 'DUP-1',
                color: 'Preto',
                size: 'M',
                price: 10000,
                stock: 3,
              },
              {
                sku: 'DUP-1',
                color: 'Preto',
                size: 'G',
                price: 10000,
                stock: 2,
              },
            ],
          }),
        );
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(ResourceConflictException);
        expect((error as ResourceConflictException).errors).toEqual([
          { field: 'variants', code: 'SKU_ALREADY_EXISTS' },
        ]);
      }
    });

    it('throws CATEGORY_NOT_FOUND when any categoryId does not exist', async () => {
      managerMock.findBy.mockResolvedValue([]);

      try {
        await service.create(makeCreateDto());
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(ResourceNotFoundException);
        expect((error as ResourceNotFoundException).errors).toEqual([
          { field: 'categoryIds', code: 'CATEGORY_NOT_FOUND' },
        ]);
      }
    });

    it('throws PRODUCT_SLUG_ALREADY_EXISTS when slug is already taken', async () => {
      managerMock.findBy.mockResolvedValue([makeCategory()]);
      managerMock.findOneBy.mockResolvedValue(makeProduct());

      try {
        await service.create(makeCreateDto());
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(ResourceConflictException);
        expect((error as ResourceConflictException).errors).toEqual([
          { field: 'slug', code: 'PRODUCT_SLUG_ALREADY_EXISTS' },
        ]);
      }
    });
  });

  describe('update', () => {
    it('updates fiscal/shipping fields and activates a draft product', async () => {
      const existing = makeProduct();
      const activated = makeProduct({
        status: ProductStatus.ACTIVE,
        ncm: '62044300',
        origin: ProductOrigin.NATIONAL,
        unit: ProductUnit.UN,
        weight: 350,
        height: 10,
        width: 25,
        length: 30,
      });

      managerMock.findOne
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce(activated);

      const result = await service.update(productId, {
        status: ProductStatus.ACTIVE,
        ncm: '62044300',
        origin: ProductOrigin.NATIONAL,
        unit: ProductUnit.UN,
        weight: 350,
        height: 10,
        width: 25,
        length: 30,
      });

      expect(result.status).toBe(ProductStatus.ACTIVE);
      expect(result.weight).toBe(350);
    });

    it('blocks clearing shipping fields on an active product', async () => {
      const active = makeProduct({
        status: ProductStatus.ACTIVE,
        ncm: '62044300',
        origin: ProductOrigin.NATIONAL,
        unit: ProductUnit.UN,
        weight: 350,
        height: 10,
        width: 25,
        length: 30,
      });
      managerMock.findOne.mockResolvedValueOnce(active);

      try {
        await service.update(productId, { weight: null, ncm: null });
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationException);
        expect((error as ValidationException).errors).toEqual([
          { field: 'ncm', code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED' },
          { field: 'weight', code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED' },
        ]);
      }
    });

    it('throws VARIANT_NOT_FOUND when updating a variant id not owned by the product', async () => {
      managerMock.findOne.mockResolvedValueOnce(makeProduct());

      try {
        await service.update(productId, {
          variants: [
            {
              id: '99999999-9999-4999-8999-999999999999',
              sku: 'OTHER-SKU',
              color: 'Azul',
              size: 'P',
              price: 19990,
              stock: 2,
            },
          ],
        });
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(ResourceNotFoundException);
        expect((error as ResourceNotFoundException).errors).toEqual([
          { field: 'variants', code: 'VARIANT_NOT_FOUND' },
        ]);
      }
    });
  });

  describe('softDelete', () => {
    it('marks an existing product as inactive', async () => {
      const existing = makeProduct({ status: ProductStatus.ACTIVE });
      productsRepoMock.findOneBy.mockResolvedValue(existing);

      await service.softDelete(productId);

      expect(existing.status).toBe(ProductStatus.INACTIVE);
      expect(productsRepoMock.save).toHaveBeenCalledWith(existing);
    });

    it('throws PRODUCT_NOT_FOUND when product does not exist', async () => {
      productsRepoMock.findOneBy.mockResolvedValue(null);

      await expect(service.softDelete(productId)).rejects.toThrow(
        ResourceNotFoundException,
      );
    });
  });

  describe('catalog and admin read queries', () => {
    it('listPublic forces active status, applies filters and escaping, preserves page order, and sorts images', async () => {
      const p1 = makeProduct({
        id: '11111111-1111-4111-8111-111111111111',
        status: ProductStatus.ACTIVE,
        images: [
          {
            id: 'img-b',
            productId: '11111111-1111-4111-8111-111111111111',
            url: `${validCloudinaryImage}?b`,
            position: 1,
            product: {} as Product,
            createdAt: new Date(),
          },
          {
            id: 'img-a',
            productId: '11111111-1111-4111-8111-111111111111',
            url: validCloudinaryImage,
            position: 0,
            product: {} as Product,
            createdAt: new Date(),
          },
        ],
      });
      const p2 = makeProduct({
        id: '22222222-2222-4222-8222-222222222222',
        status: ProductStatus.ACTIVE,
      });

      qbMock.getManyAndCount.mockResolvedValue([
        [{ id: p2.id }, { id: p1.id }],
        5,
      ]);
      productsRepoMock.find.mockResolvedValue([p1, p2]);

      const result = await service.listPublic({
        page: 2,
        limit: 2,
        categoryId,
        categorySlug: 'vestidos',
        search: '50%_off!',
      });

      expect(qbMock.andWhere).toHaveBeenCalledWith('p.status = :status', {
        status: ProductStatus.ACTIVE,
      });
      expect(qbMock.innerJoin).toHaveBeenCalledWith('p.categories', 'category');
      expect(qbMock.andWhere).toHaveBeenCalledWith(
        'category.id = :categoryId',
        { categoryId },
      );
      expect(qbMock.andWhere).toHaveBeenCalledWith(
        'category.slug = :categorySlug',
        { categorySlug: 'vestidos' },
      );
      expect(qbMock.andWhere).toHaveBeenCalledWith(
        "LOWER(p.name) LIKE :search ESCAPE '!'",
        { search: '%50!%!_off!!%' },
      );
      expect(qbMock.skip).toHaveBeenCalledWith(2);
      expect(qbMock.take).toHaveBeenCalledWith(2);
      expect(result.meta).toEqual({
        page: 2,
        limit: 2,
        total: 5,
        totalPages: 3,
      });
      expect(result.items.map((item) => item.id)).toEqual([p2.id, p1.id]);
      expect(result.items[1].images.map((img) => img.position)).toEqual([0, 1]);
    });

    it('listPublic returns empty items and totalPages 0 without hydrating when no matches', async () => {
      qbMock.getManyAndCount.mockResolvedValue([[], 0]);

      const result = await service.listPublic({ page: 1, limit: 20 });

      expect(result).toEqual({
        items: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });
      expect(productsRepoMock.find).not.toHaveBeenCalled();
    });

    it('listAdmin omits status filter when not provided and applies it when provided', async () => {
      qbMock.getManyAndCount.mockResolvedValue([[], 0]);

      await service.listAdmin({ page: 1, limit: 10 });
      expect(qbMock.andWhere).not.toHaveBeenCalledWith(
        'p.status = :status',
        expect.anything(),
      );

      await service.listAdmin({
        page: 1,
        limit: 10,
        status: ProductStatus.DRAFT,
      });
      expect(qbMock.andWhere).toHaveBeenCalledWith('p.status = :status', {
        status: ProductStatus.DRAFT,
      });
    });

    it('findPublicById and findPublicBySlug require active status and sort images', async () => {
      const active = makeProduct({
        status: ProductStatus.ACTIVE,
        images: [
          {
            id: 'img-2',
            productId,
            url: `${validCloudinaryImage}?2`,
            position: 1,
            product: {} as Product,
            createdAt: new Date(),
          },
          {
            id: 'img-1',
            productId,
            url: validCloudinaryImage,
            position: 0,
            product: {} as Product,
            createdAt: new Date(),
          },
        ],
      });
      productsRepoMock.findOne.mockResolvedValueOnce(active);

      const byId = await service.findPublicById(productId);
      expect(byId.images.map((img) => img.position)).toEqual([0, 1]);
      expect(productsRepoMock.findOne).toHaveBeenCalledWith({
        where: { id: productId, status: ProductStatus.ACTIVE },
        relations: { categories: true, images: true, variants: true },
      });

      productsRepoMock.findOne.mockResolvedValueOnce(null);
      await expect(service.findPublicBySlug('missing-slug')).rejects.toThrow(
        ResourceNotFoundException,
      );
    });

    it('findAdminById returns draft or inactive products and throws when missing', async () => {
      const draft = makeProduct({ status: ProductStatus.DRAFT });
      productsRepoMock.findOne.mockResolvedValueOnce(draft);

      const result = await service.findAdminById(productId);
      expect(result.status).toBe(ProductStatus.DRAFT);
      expect(productsRepoMock.findOne).toHaveBeenCalledWith({
        where: { id: productId },
        relations: { categories: true, images: true, variants: true },
      });

      productsRepoMock.findOne.mockResolvedValueOnce(null);
      await expect(service.findAdminById(productId)).rejects.toThrow(
        ResourceNotFoundException,
      );
    });
  });
});
