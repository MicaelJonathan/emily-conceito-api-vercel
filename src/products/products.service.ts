import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, type EntityManager, In, Repository } from 'typeorm';
import { Category } from '../categories/entities/category.entity.js';
import type { ErrorDetail } from '../common/errors/error-response.js';
import { ResourceConflictException } from '../common/errors/exceptions/resource-conflict.exception.js';
import { ResourceNotFoundException } from '../common/errors/exceptions/resource-not-found.exception.js';
import { ValidationException } from '../common/errors/exceptions/validation.exception.js';
import { SLUG_REGEX, slugify } from '../common/utils/slugify.js';
import { CloudinaryService } from '../uploads/cloudinary.service.js';
import type { CreateProductRequestDto } from './dto/create-product.request.dto.js';
import type { UpdateProductRequestDto } from './dto/update-product.request.dto.js';
import { Product } from './entities/product.entity.js';
import { ProductImage } from './entities/product-image.entity.js';
import { ProductVariant } from './entities/product-variant.entity.js';
import { ProductStatus } from './enums/product-status.enum.js';

const ACTIVATION_REQUIRED_FIELDS = [
  'ncm',
  'origin',
  'unit',
  'weight',
  'height',
  'width',
  'length',
] as const;

type ActivationCandidate = {
  status: ProductStatus;
  ncm: string | null | undefined;
  origin: string | null | undefined;
  unit: string | null | undefined;
  weight: number | null | undefined;
  height: number | null | undefined;
  width: number | null | undefined;
  length: number | null | undefined;
};

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    private readonly dataSource: DataSource,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async create(dto: CreateProductRequestDto): Promise<Product> {
    const status = dto.status ?? ProductStatus.DRAFT;
    const slug = dto.slug ?? slugify(dto.name);

    const validationErrors: ErrorDetail[] = [];

    if (slug.length < 2 || slug.length > 180 || !SLUG_REGEX.test(slug)) {
      validationErrors.push({ field: 'slug', code: 'SLUG_INVALID' });
    }

    validationErrors.push(...this.collectImageUrlErrors(dto.images));
    validationErrors.push(
      ...this.collectActivationErrors({
        status,
        ncm: dto.ncm,
        origin: dto.origin,
        unit: dto.unit,
        weight: dto.weight,
        height: dto.height,
        width: dto.width,
        length: dto.length,
      }),
    );

    if (validationErrors.length > 0) {
      throw new ValidationException(validationErrors);
    }

    this.assertUniqueSkusInPayload(dto.variants);

    const uniqueCategoryIds = [...new Set(dto.categoryIds)];

    return this.dataSource.transaction(async (manager) => {
      const categories = await this.loadCategoriesOrFail(
        manager,
        uniqueCategoryIds,
      );

      const existingSlug = await manager.findOneBy(Product, { slug });
      if (existingSlug) {
        throw new ResourceConflictException(
          'PRODUCT_SLUG_ALREADY_EXISTS',
          'slug',
        );
      }

      const incomingSkus = dto.variants.map((variant) => variant.sku);
      const existingVariants = await manager.findBy(ProductVariant, {
        sku: In(incomingSkus),
      });
      if (existingVariants.length > 0) {
        throw new ResourceConflictException('SKU_ALREADY_EXISTS', 'variants');
      }

      const product = manager.create(Product, {
        name: dto.name,
        slug,
        description: dto.description,
        brand: dto.brand,
        status,
        ncm: dto.ncm ?? null,
        origin: dto.origin ?? null,
        unit: dto.unit ?? null,
        cfop: dto.cfop ?? null,
        cest: dto.cest ?? null,
        weight: dto.weight ?? null,
        height: dto.height ?? null,
        width: dto.width ?? null,
        length: dto.length ?? null,
        categories,
      });

      const savedProduct = await manager.save(Product, product);

      const images = dto.images.map((url, position) =>
        manager.create(ProductImage, {
          productId: savedProduct.id,
          url,
          position,
        }),
      );
      await manager.save(ProductImage, images);

      const variants = dto.variants.map((variant) =>
        manager.create(ProductVariant, {
          productId: savedProduct.id,
          sku: variant.sku,
          color: variant.color,
          size: variant.size,
          price: variant.price,
          compareAtPrice: variant.compareAtPrice ?? null,
          costPrice: variant.costPrice ?? null,
          stock: variant.stock,
        }),
      );
      await manager.save(ProductVariant, variants);

      return this.loadProductWithRelationsOrFail(manager, savedProduct.id);
    });
  }

  async update(id: string, dto: UpdateProductRequestDto): Promise<Product> {
    return this.dataSource.transaction(async (manager) => {
      const product = await this.loadProductWithRelationsOrFail(manager, id);

      const mergedStatus = dto.status ?? product.status;
      const mergedNcm = dto.ncm !== undefined ? dto.ncm : product.ncm;
      const mergedOrigin =
        dto.origin !== undefined ? dto.origin : product.origin;
      const mergedUnit = dto.unit !== undefined ? dto.unit : product.unit;
      const mergedWeight =
        dto.weight !== undefined ? dto.weight : product.weight;
      const mergedHeight =
        dto.height !== undefined ? dto.height : product.height;
      const mergedWidth = dto.width !== undefined ? dto.width : product.width;
      const mergedLength =
        dto.length !== undefined ? dto.length : product.length;

      const validationErrors: ErrorDetail[] = [];

      if (dto.images !== undefined) {
        validationErrors.push(...this.collectImageUrlErrors(dto.images));
      }

      validationErrors.push(
        ...this.collectActivationErrors({
          status: mergedStatus,
          ncm: mergedNcm,
          origin: mergedOrigin,
          unit: mergedUnit,
          weight: mergedWeight,
          height: mergedHeight,
          width: mergedWidth,
          length: mergedLength,
        }),
      );

      if (validationErrors.length > 0) {
        throw new ValidationException(validationErrors);
      }

      if (dto.slug !== undefined && dto.slug !== product.slug) {
        const existingSlug = await manager.findOneBy(Product, {
          slug: dto.slug,
        });
        if (existingSlug) {
          throw new ResourceConflictException(
            'PRODUCT_SLUG_ALREADY_EXISTS',
            'slug',
          );
        }
        product.slug = dto.slug;
      }

      if (dto.name !== undefined) product.name = dto.name;
      if (dto.description !== undefined) product.description = dto.description;
      if (dto.brand !== undefined) product.brand = dto.brand;
      product.status = mergedStatus;
      product.ncm = mergedNcm;
      product.origin = mergedOrigin;
      product.unit = mergedUnit;
      if (dto.cfop !== undefined) product.cfop = dto.cfop;
      if (dto.cest !== undefined) product.cest = dto.cest;
      product.weight = mergedWeight;
      product.height = mergedHeight;
      product.width = mergedWidth;
      product.length = mergedLength;

      if (dto.categoryIds !== undefined) {
        const uniqueCategoryIds = [...new Set(dto.categoryIds)];
        product.categories = await this.loadCategoriesOrFail(
          manager,
          uniqueCategoryIds,
        );
      }

      if (dto.variants !== undefined) {
        this.assertUniqueSkusInPayload(dto.variants);

        const existingById = new Map(
          product.variants.map((variant) => [variant.id, variant]),
        );

        for (const incoming of dto.variants) {
          if (incoming.id !== undefined && !existingById.has(incoming.id)) {
            throw new ResourceNotFoundException(
              'VARIANT_NOT_FOUND',
              'variants',
            );
          }
        }

        const incomingSkus = dto.variants.map((variant) => variant.sku);
        const conflictingSkus = await manager.findBy(ProductVariant, {
          sku: In(incomingSkus),
        });
        const foreignConflict = conflictingSkus.some(
          (variant) => variant.productId !== product.id,
        );
        if (foreignConflict) {
          throw new ResourceConflictException('SKU_ALREADY_EXISTS', 'variants');
        }

        const retainedIds = new Set(
          dto.variants
            .map((variant) => variant.id)
            .filter((variantId): variantId is string => variantId !== undefined),
        );

        const toRemove = product.variants.filter(
          (variant) => !retainedIds.has(variant.id),
        );
        if (toRemove.length > 0) {
          await manager.remove(ProductVariant, toRemove);
        }

        const variantsToSave = dto.variants.map((incoming) => {
          if (incoming.id !== undefined) {
            const existing = existingById.get(incoming.id)!;
            existing.sku = incoming.sku;
            existing.color = incoming.color;
            existing.size = incoming.size;
            existing.price = incoming.price;
            existing.compareAtPrice = incoming.compareAtPrice ?? null;
            existing.costPrice = incoming.costPrice ?? null;
            existing.stock = incoming.stock;
            return existing;
          }

          return manager.create(ProductVariant, {
            productId: product.id,
            sku: incoming.sku,
            color: incoming.color,
            size: incoming.size,
            price: incoming.price,
            compareAtPrice: incoming.compareAtPrice ?? null,
            costPrice: incoming.costPrice ?? null,
            stock: incoming.stock,
          });
        });

        await manager.save(ProductVariant, variantsToSave);
      }

      if (dto.images !== undefined) {
        await manager.delete(ProductImage, { productId: product.id });
        const newImages = dto.images.map((url, position) =>
          manager.create(ProductImage, {
            productId: product.id,
            url,
            position,
          }),
        );
        await manager.save(ProductImage, newImages);
      }

      await manager.save(Product, product);

      return this.loadProductWithRelationsOrFail(manager, product.id);
    });
  }

  async softDelete(id: string): Promise<void> {
    const product = await this.productsRepository.findOneBy({ id });
    if (!product) {
      throw new ResourceNotFoundException('PRODUCT_NOT_FOUND');
    }

    product.status = ProductStatus.INACTIVE;
    await this.productsRepository.save(product);
  }

  private collectImageUrlErrors(images: readonly string[]): ErrorDetail[] {
    const errors: ErrorDetail[] = [];

    for (let index = 0; index < images.length; index++) {
      if (!this.cloudinaryService.isAllowedImageUrl(images[index])) {
        errors.push({
          field: `images.${index}`,
          code: 'IMAGE_URL_NOT_ALLOWED',
        });
      }
    }

    return errors;
  }

  private collectActivationErrors(
    candidate: ActivationCandidate,
  ): ErrorDetail[] {
    if (candidate.status !== ProductStatus.ACTIVE) {
      return [];
    }

    const errors: ErrorDetail[] = [];

    for (const field of ACTIVATION_REQUIRED_FIELDS) {
      if (candidate[field] === null || candidate[field] === undefined) {
        errors.push({
          field,
          code: 'PRODUCT_ACTIVATION_FIELD_REQUIRED',
        });
      }
    }

    return errors;
  }

  private assertUniqueSkusInPayload(
    variants: readonly { sku: string }[],
  ): void {
    const seen = new Set<string>();
    for (const variant of variants) {
      if (seen.has(variant.sku)) {
        throw new ResourceConflictException('SKU_ALREADY_EXISTS', 'variants');
      }
      seen.add(variant.sku);
    }
  }

  private async loadCategoriesOrFail(
    manager: EntityManager,
    uniqueCategoryIds: string[],
  ): Promise<Category[]> {
    const categories = await manager.findBy(Category, {
      id: In(uniqueCategoryIds),
    });

    if (categories.length !== uniqueCategoryIds.length) {
      throw new ResourceNotFoundException('CATEGORY_NOT_FOUND', 'categoryIds');
    }

    return categories;
  }

  private async loadProductWithRelationsOrFail(
    manager: EntityManager,
    id: string,
  ): Promise<Product> {
    const product = await manager.findOne(Product, {
      where: { id },
      relations: {
        categories: true,
        images: true,
        variants: true,
      },
    });

    if (!product) {
      throw new ResourceNotFoundException('PRODUCT_NOT_FOUND');
    }

    product.images.sort((a, b) => a.position - b.position);
    return product;
  }
}
