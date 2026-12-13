import type { Repository, SelectQueryBuilder } from 'typeorm';
import type { User } from './entities/user.entity.js';
import { UserRole } from './user-role.enum.js';
import { UsersService } from './users.service.js';

function createRepositoryMock() {
  const getOne = vi.fn<() => Promise<User | null>>();
  const where = vi.fn().mockReturnThis();
  const addSelect = vi.fn().mockReturnThis();
  const queryBuilder = {
    addSelect,
    where,
    getOne,
  } as unknown as SelectQueryBuilder<User>;

  const repository = {
    find: vi.fn(),
    create: vi.fn((data: Partial<User>) => data),
    save: vi.fn(async (entity: Partial<User>) => ({
      ...entity,
      id: 'generated-uuid',
      createdAt: new Date('2026-12-13T12:00:00.000Z'),
      updatedAt: new Date('2026-12-13T12:00:00.000Z'),
    })),
    createQueryBuilder: vi.fn().mockReturnValue(queryBuilder),
    findOneBy: vi.fn(),
  };

  return { repository, addSelect, where, getOne };
}

describe('UsersService', () => {
  it('detects no conflicts, single conflicts, and both email + cpf conflicts', async () => {
    const { repository } = createRepositoryMock();
    const service = new UsersService(repository as unknown as Repository<User>);

    repository.find.mockResolvedValueOnce([]);
    await expect(
      service.findConflicts('ana@example.com', '52998224725'),
    ).resolves.toEqual({ emailExists: false, cpfExists: false });

    repository.find.mockResolvedValueOnce([
      { email: 'ana@example.com', cpf: '11144477735' },
      { email: 'other@example.com', cpf: '52998224725' },
    ]);
    await expect(
      service.findConflicts('ana@example.com', '52998224725'),
    ).resolves.toEqual({ emailExists: true, cpfExists: true });
  });

  it('creates a customer user regardless of external input', async () => {
    const { repository } = createRepositoryMock();
    const service = new UsersService(repository as unknown as Repository<User>);

    const saved = await service.create({
      name: 'Ana',
      email: 'ana@example.com',
      cpf: '52998224725',
      passwordHash: '$2b$11$hashed',
    });

    expect(repository.create).toHaveBeenCalledWith({
      name: 'Ana',
      email: 'ana@example.com',
      cpf: '52998224725',
      passwordHash: '$2b$11$hashed',
      role: UserRole.CUSTOMER,
    });
    expect(saved.role).toBe(UserRole.CUSTOMER);
  });

  it('delegates findById to findOneBy({ id })', async () => {
    const { repository } = createRepositoryMock();
    const service = new UsersService(repository as unknown as Repository<User>);
    repository.findOneBy.mockResolvedValueOnce(null);

    const found = await service.findById('user-id');

    expect(found).toBeNull();
    expect(repository.findOneBy).toHaveBeenCalledWith({ id: 'user-id' });
  });

  it('explicitly selects passwordHash when finding by email for login', async () => {
    const { repository, addSelect, where, getOne } = createRepositoryMock();
    const service = new UsersService(repository as unknown as Repository<User>);
    getOne.mockResolvedValueOnce(null);

    const found = await service.findByEmailWithPassword('ana@example.com');

    expect(found).toBeNull();
    expect(repository.createQueryBuilder).toHaveBeenCalledWith('user');
    expect(addSelect).toHaveBeenCalledWith('user.passwordHash');
    expect(where).toHaveBeenCalledWith('user.email = :email', {
      email: 'ana@example.com',
    });
  });
});
