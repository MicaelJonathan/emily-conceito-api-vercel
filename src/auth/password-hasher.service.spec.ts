import { PasswordHasherService } from './password-hasher.service.js';

describe('PasswordHasherService', () => {
  const hasher = new PasswordHasherService(4);

  it('produces a bcrypt hash different from the plain password', async () => {
    const plain = 'minhaSenha123';
    const hashed = await hasher.hash(plain);

    expect(hashed).not.toBe(plain);
    expect(hashed.startsWith('$2')).toBe(true);
  });

  it('verifies matching password as true and wrong password as false', async () => {
    const hashed = await hasher.hash('correta123');

    await expect(hasher.verify('correta123', hashed)).resolves.toBe(true);
    await expect(hasher.verify('errada123', hashed)).resolves.toBe(false);
  });

  it('returns false when hash is null (running dummy comparison)', async () => {
    await expect(hasher.verify('qualquer123', null)).resolves.toBe(false);
    await expect(
      hasher.verify('emily-conceito-dummy-timing-password', null),
    ).resolves.toBe(false);
  });
});
