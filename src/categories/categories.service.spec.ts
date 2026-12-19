import type { Repository } from 'typeorm';
import { ResourceConflictException } from '../common/errors/exceptions/resource-conflict.exception.js';
import { ResourceNotFoundException } from '../common/errors/exceptions/resource-not-found.exception.js';
import { ValidationException } from '../common/errors/exceptions/validation.exception.js';
import { CategoriesService } from './categories.service.js';
import type { Category } from './entities/category.entity.js';

function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Vestidos',
    slug: 'vestidos',
    createdAt: new Date('2026-12-18T10:00:00.000Z'),
    updatedAt: new Date('2026-12-18T10:00:00.000Z'),
    ...overrides,
  };
}

describe('CategoriesService', () => {
  let service: CategoriesService;
  let repositoryMock: {
    find: ReturnType<typeof vi.fn>;
    findBy: ReturnType<typeof vi.fn>;
    findOneBy: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    query: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repositoryMock = {
      find: vi.fn(),
      findBy: vi.fn(),
      findOneBy: vi.fn(),
      create: vi.fn((data: Partial<Category>) => makeCategory(data)),
      save: vi.fn(async (entity: Category) => entity),
      remove: vi.fn(async () => undefined),
      query: vi.fn(async () => []),
    };
    service = new CategoriesService(
      repositoryMock as unknown as Repository<Category>,
    );
  });

  it('lists categories ordered by name ascending', async () => {
    const list = [makeCategory({ name: 'Bolsas', slug: 'bolsas' })];
    repositoryMock.find.mockResolvedValue(list);

    await expect(service.findAll()).resolves.toEqual(list);
    expect(repositoryMock.find).toHaveBeenCalledWith({
      order: { name: 'ASC' },
    });
  });

  it('auto-generates slug from name on create when omitted', async () => {
    repositoryMock.findOneBy.mockResolvedValue(null);

    const created = await service.create({ name: 'Vestidos Midi' });

    expect(created.slug).toBe('vestidos-midi');
    expect(repositoryMock.create).toHaveBeenCalledWith({
      name: 'Vestidos Midi',
      slug: 'vestidos-midi',
    });
  });

  it('throws SLUG_INVALID when auto-generated slug is too short', async () => {
    await expect(service.create({ name: '!!!' })).rejects.toThrow(
      ValidationException,
    );
  });

  it('throws CATEGORY_SLUG_ALREADY_EXISTS on duplicate slug', async () => {
    repositoryMock.findOneBy.mockResolvedValue(makeCategory());

    try {
      await service.create({ name: 'Vestidos', slug: 'vestidos' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ResourceConflictException);
      expect((error as ResourceConflictException).errors).toEqual([
        { field: 'slug', code: 'CATEGORY_SLUG_ALREADY_EXISTS' },
      ]);
    }
  });

  it('updates name and slug on existing category', async () => {
    const existing = makeCategory();
    repositoryMock.findOneBy
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(null);

    const updated = await service.update(existing.id, {
      name: 'Vestidos Longos',
      slug: 'vestidos-longos',
    });

    expect(updated.name).toBe('Vestidos Longos');
    expect(updated.slug).toBe('vestidos-longos');
  });

  it('throws CATEGORY_NOT_FOUND when updating missing category', async () => {
    repositoryMock.findOneBy.mockResolvedValue(null);

    await expect(
      service.update('11111111-1111-4111-8111-111111111111', {
        name: 'Perfumes',
      }),
    ).rejects.toThrow(ResourceNotFoundException);
  });

  it('throws CATEGORY_IN_USE when deleting category linked to products', async () => {
    const existing = makeCategory();
    repositoryMock.findOneBy.mockResolvedValue(existing);
    repositoryMock.query.mockResolvedValue([{ '1': 1 }]);

    try {
      await service.remove(existing.id);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ResourceConflictException);
      expect((error as ResourceConflictException).errors).toEqual([
        { field: null, code: 'CATEGORY_IN_USE' },
      ]);
    }
    expect(repositoryMock.remove).not.toHaveBeenCalled();
  });

  it('removes an unused category', async () => {
    const existing = makeCategory();
    repositoryMock.findOneBy.mockResolvedValue(existing);
    repositoryMock.query.mockResolvedValue([]);

    await service.remove(existing.id);

    expect(repositoryMock.remove).toHaveBeenCalledWith(existing);
  });
});
