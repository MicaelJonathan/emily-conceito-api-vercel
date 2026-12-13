import type { User } from '../entities/user.entity.js';
import { UserRole } from '../user-role.enum.js';
import { userResponseSchema } from './user.response.dto.js';

describe('userResponseSchema', () => {
  it('keeps only the public user fields and strips passwordHash, cpf, updatedAt, and unknown keys', async () => {
    const createdAt = new Date('2026-12-13T12:00:00.000Z');
    const user: User & { extraSecret?: string } = {
      id: 'f7d5b4a2-2d13-4b9d-88e9-111111111111',
      name: 'Emily Silva',
      email: 'emily@example.com',
      passwordHash: '$2b$11$secret-hash',
      role: UserRole.CUSTOMER,
      cpf: '52998224725',
      createdAt,
      updatedAt: new Date('2026-12-13T13:00:00.000Z'),
      extraSecret: 'must-not-leak',
    };

    const result = await userResponseSchema['~standard'].validate(user);

    expect(result.issues).toBeUndefined();
    if (!result.issues) {
      expect(result.value).toEqual({
        id: user.id,
        name: 'Emily Silva',
        email: 'emily@example.com',
        role: UserRole.CUSTOMER,
        createdAt,
      });
      expect(Object.keys(result.value).sort()).toEqual([
        'createdAt',
        'email',
        'id',
        'name',
        'role',
      ]);
    }
  });
});
