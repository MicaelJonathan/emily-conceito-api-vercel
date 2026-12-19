import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ResourceConflictException } from '../common/errors/exceptions/resource-conflict.exception.js';
import { ResourceNotFoundException } from '../common/errors/exceptions/resource-not-found.exception.js';
import { ValidationException } from '../common/errors/exceptions/validation.exception.js';
import { SLUG_REGEX, slugify } from '../common/utils/slugify.js';
import type { CreateCategoryRequestDto } from './dto/create-category.request.dto.js';
import type { UpdateCategoryRequestDto } from './dto/update-category.request.dto.js';
import { Category } from './entities/category.entity.js';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoriesRepository: Repository<Category>,
  ) {}

  findAll(): Promise<Category[]> {
    return this.categoriesRepository.find({
      order: { name: 'ASC' },
    });
  }

  findByIds(ids: string[]): Promise<Category[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }

    return this.categoriesRepository.findBy({ id: In(ids) });
  }

  async create(dto: CreateCategoryRequestDto): Promise<Category> {
    const slug = dto.slug ?? slugify(dto.name);

    if (slug.length < 2 || slug.length > 120 || !SLUG_REGEX.test(slug)) {
      throw new ValidationException([{ field: 'slug', code: 'SLUG_INVALID' }]);
    }

    const existing = await this.categoriesRepository.findOneBy({ slug });
    if (existing) {
      throw new ResourceConflictException(
        'CATEGORY_SLUG_ALREADY_EXISTS',
        'slug',
      );
    }

    const category = this.categoriesRepository.create({
      name: dto.name,
      slug,
    });

    return this.categoriesRepository.save(category);
  }

  async update(id: string, dto: UpdateCategoryRequestDto): Promise<Category> {
    const category = await this.categoriesRepository.findOneBy({ id });
    if (!category) {
      throw new ResourceNotFoundException('CATEGORY_NOT_FOUND');
    }

    if (dto.slug !== undefined && dto.slug !== category.slug) {
      const existing = await this.categoriesRepository.findOneBy({
        slug: dto.slug,
      });
      if (existing) {
        throw new ResourceConflictException(
          'CATEGORY_SLUG_ALREADY_EXISTS',
          'slug',
        );
      }
      category.slug = dto.slug;
    }

    if (dto.name !== undefined) {
      category.name = dto.name;
    }

    return this.categoriesRepository.save(category);
  }

  async remove(id: string): Promise<void> {
    const category = await this.categoriesRepository.findOneBy({ id });
    if (!category) {
      throw new ResourceNotFoundException('CATEGORY_NOT_FOUND');
    }

    const linkedProducts: unknown[] = await this.categoriesRepository.query(
      'SELECT 1 FROM product_categories WHERE category_id = ? LIMIT 1',
      [id],
    );

    if (linkedProducts.length > 0) {
      throw new ResourceConflictException('CATEGORY_IN_USE');
    }

    await this.categoriesRepository.remove(category);
  }
}
