import type { JwtService } from '@nestjs/jwt';
import { AuthenticationException } from '../common/errors/exceptions/authentication.exception.js';
import { ResourceConflictException } from '../common/errors/exceptions/resource-conflict.exception.js';
import type { User } from '../users/entities/user.entity.js';
import { UserRole } from '../users/user-role.enum.js';
import type { CreateUserInput, UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import { PasswordHasherService } from './password-hasher.service.js';

function createHarness() {
  const passwordHasher = new PasswordHasherService(4);
  const verifySpy = vi.spyOn(passwordHasher, 'verify');

  const usersService = {
    findConflicts: vi.fn().mockResolvedValue({
      emailExists: false,
      cpfExists: false,
    }),
    create: vi.fn(
      async (input: CreateUserInput): Promise<User> => ({
        id: 'user-uuid-1',
        name: input.name,
        email: input.email,
        cpf: input.cpf,
        passwordHash: input.passwordHash,
        role: UserRole.CUSTOMER,
        createdAt: new Date('2026-12-13T12:00:00.000Z'),
        updatedAt: new Date('2026-12-13T12:00:00.000Z'),
      }),
    ),
    findByEmailWithPassword: vi.fn<() => Promise<User | null>>(),
  };

  const jwtService = {
    signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
  };

  const authService = new AuthService(
    usersService as unknown as UsersService,
    passwordHasher,
    jwtService as unknown as JwtService,
  );

  return { authService, usersService, passwordHasher, verifySpy, jwtService };
}

describe('AuthService', () => {
  describe('register', () => {
    const validDto = {
      name: 'Emily Silva',
      email: 'emily@example.com',
      cpf: '52998224725',
      password: 'senha123',
    };

    it('hashes the password and creates a customer user entity', async () => {
      const { authService, usersService } = createHarness();

      const createdUser = await authService.register(validDto);

      expect(usersService.create).toHaveBeenCalledTimes(1);
      const createdArg = usersService.create.mock.calls[0]![0];
      expect(createdArg.passwordHash).not.toBe(validDto.password);
      expect(createdArg.passwordHash.startsWith('$2')).toBe(true);

      expect(createdUser.id).toBe('user-uuid-1');
      expect(createdUser.name).toBe('Emily Silva');
      expect(createdUser.email).toBe('emily@example.com');
      expect(createdUser.role).toBe(UserRole.CUSTOMER);
      expect(createdUser.passwordHash.startsWith('$2')).toBe(true);
    });

    it('throws ResourceConflictException on single conflict (email only or cpf only)', async () => {
      const { authService, usersService } = createHarness();

      usersService.findConflicts.mockResolvedValueOnce({
        emailExists: true,
        cpfExists: false,
      });

      await expect(authService.register(validDto)).rejects.toSatisfy(
        (err: unknown) =>
          err instanceof ResourceConflictException &&
          JSON.stringify(err.errors) ===
            JSON.stringify([{ field: 'email', code: 'EMAIL_ALREADY_EXISTS' }]),
      );

      usersService.findConflicts.mockResolvedValueOnce({
        emailExists: false,
        cpfExists: true,
      });

      await expect(authService.register(validDto)).rejects.toSatisfy(
        (err: unknown) =>
          err instanceof ResourceConflictException &&
          JSON.stringify(err.errors) ===
            JSON.stringify([{ field: 'cpf', code: 'CPF_ALREADY_EXISTS' }]),
      );
      expect(usersService.create).not.toHaveBeenCalled();
    });

    it('throws ResourceConflictException listing both fields when email and cpf both conflict', async () => {
      const { authService, usersService } = createHarness();

      usersService.findConflicts.mockResolvedValueOnce({
        emailExists: true,
        cpfExists: true,
      });

      await expect(authService.register(validDto)).rejects.toSatisfy(
        (err: unknown) =>
          err instanceof ResourceConflictException &&
          JSON.stringify(err.errors) ===
            JSON.stringify([
              { field: 'email', code: 'EMAIL_ALREADY_EXISTS' },
              { field: 'cpf', code: 'CPF_ALREADY_EXISTS' },
            ]),
      );
      expect(usersService.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('signs a JWT with { sub: user.id } and returns { accessToken } on valid credentials', async () => {
      const { authService, usersService, passwordHasher, jwtService } =
        createHarness();
      const passwordHash = await passwordHasher.hash('senha123');

      usersService.findByEmailWithPassword.mockResolvedValueOnce({
        id: 'user-uuid-42',
        name: 'Emily',
        email: 'emily@example.com',
        cpf: '52998224725',
        passwordHash,
        role: UserRole.CUSTOMER,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const response = await authService.login({
        email: 'emily@example.com',
        password: 'senha123',
      });

      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: 'user-uuid-42',
      });
      expect(response).toEqual({ accessToken: 'signed-jwt-token' });
    });

    it('throws the exact same INVALID_CREDENTIALS 401 for unknown email and wrong password', async () => {
      const { authService, usersService, passwordHasher, verifySpy } =
        createHarness();
      const passwordHash = await passwordHasher.hash('correta123');

      usersService.findByEmailWithPassword.mockResolvedValueOnce(null);
      let unknownEmailError: AuthenticationException | undefined;
      try {
        await authService.login({
          email: 'nobody@example.com',
          password: 'anyPassword123',
        });
      } catch (err) {
        unknownEmailError = err as AuthenticationException;
      }

      expect(verifySpy).toHaveBeenCalledWith('anyPassword123', null);

      usersService.findByEmailWithPassword.mockResolvedValueOnce({
        id: 'user-uuid-42',
        name: 'Emily',
        email: 'emily@example.com',
        cpf: '52998224725',
        passwordHash,
        role: UserRole.CUSTOMER,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      let wrongPasswordError: AuthenticationException | undefined;
      try {
        await authService.login({
          email: 'emily@example.com',
          password: 'wrongPassword123',
        });
      } catch (err) {
        wrongPasswordError = err as AuthenticationException;
      }

      expect(unknownEmailError).toBeInstanceOf(AuthenticationException);
      expect(wrongPasswordError).toBeInstanceOf(AuthenticationException);
      expect(unknownEmailError!.getStatus()).toBe(401);
      expect(wrongPasswordError!.getStatus()).toBe(401);
      expect(unknownEmailError!.errors).toEqual([
        { field: null, code: 'INVALID_CREDENTIALS' },
      ]);
      expect(wrongPasswordError!.errors).toEqual(unknownEmailError!.errors);
    });
  });
});
