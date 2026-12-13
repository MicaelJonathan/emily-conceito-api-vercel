import type { ExecutionContext } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { TokenExpiredError } from '@nestjs/jwt';
import { AuthenticationException } from '../../common/errors/exceptions/authentication.exception.js';
import type { User } from '../../users/entities/user.entity.js';
import { UserRole } from '../../users/user-role.enum.js';
import type { UsersService } from '../../users/users.service.js';
import type { AuthenticatedRequest } from '../types/authenticated-request.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

const user: User = {
  id: 'user-uuid-1',
  name: 'Emily Silva',
  email: 'emily@example.com',
  cpf: '52998224725',
  passwordHash: 'hidden',
  role: UserRole.CUSTOMER,
  createdAt: new Date('2026-12-13T18:00:00.000Z'),
  updatedAt: new Date('2026-12-13T18:00:00.000Z'),
};

function createContext(authorization?: string) {
  const request = {
    headers: authorization === undefined ? {} : { authorization },
  } as AuthenticatedRequest;

  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as ExecutionContext;

  return { context, request };
}

function createGuard() {
  const jwtService = {
    verifyAsync: vi.fn(),
  };
  const usersService = {
    findById: vi.fn<() => Promise<User | null>>(),
  };
  const guard = new JwtAuthGuard(
    jwtService as unknown as JwtService,
    usersService as unknown as UsersService,
  );

  return { guard, jwtService, usersService };
}

describe('JwtAuthGuard', () => {
  it('rejects a missing Authorization header with UNAUTHORIZED', async () => {
    const { guard } = createGuard();
    const { context } = createContext();

    await expect(guard.canActivate(context)).rejects.toEqual(
      new AuthenticationException('UNAUTHORIZED'),
    );
  });

  it.each(['', 'Bearer', 'Basic abc', 'Bearer token extra'])(
    'rejects a malformed Authorization header (%j) with UNAUTHORIZED',
    async (authorization) => {
      const { guard, jwtService } = createGuard();
      const { context } = createContext(authorization);

      await expect(guard.canActivate(context)).rejects.toEqual(
        new AuthenticationException('UNAUTHORIZED'),
      );
      expect(jwtService.verifyAsync).not.toHaveBeenCalled();
    },
  );

  it('rejects an expired token with TOKEN_EXPIRED', async () => {
    const { guard, jwtService } = createGuard();
    const { context } = createContext('Bearer expired-token');
    jwtService.verifyAsync.mockRejectedValueOnce(
      new TokenExpiredError('jwt expired', new Date('2026-12-13T17:00:00.000Z')),
    );

    await expect(guard.canActivate(context)).rejects.toEqual(
      new AuthenticationException('TOKEN_EXPIRED'),
    );
  });

  it('rejects an invalid signature with TOKEN_INVALID', async () => {
    const { guard, jwtService } = createGuard();
    const { context } = createContext('Bearer tampered-token');
    jwtService.verifyAsync.mockRejectedValueOnce(new Error('invalid signature'));

    await expect(guard.canActivate(context)).rejects.toEqual(
      new AuthenticationException('TOKEN_INVALID'),
    );
  });

  it.each([{}, { sub: '' }, { sub: 123 }])(
    'rejects a payload without a non-empty string sub (%j) with TOKEN_INVALID',
    async (payload) => {
      const { guard, jwtService, usersService } = createGuard();
      const { context } = createContext('Bearer token');
      jwtService.verifyAsync.mockResolvedValueOnce(payload);

      await expect(guard.canActivate(context)).rejects.toEqual(
        new AuthenticationException('TOKEN_INVALID'),
      );
      expect(usersService.findById).not.toHaveBeenCalled();
    },
  );

  it('rejects a deleted user with TOKEN_INVALID', async () => {
    const { guard, jwtService, usersService } = createGuard();
    const { context } = createContext('Bearer token');
    jwtService.verifyAsync.mockResolvedValueOnce({ sub: 'missing-user' });
    usersService.findById.mockResolvedValueOnce(null);

    await expect(guard.canActivate(context)).rejects.toEqual(
      new AuthenticationException('TOKEN_INVALID'),
    );
    expect(usersService.findById).toHaveBeenCalledWith('missing-user');
  });

  it('attaches the loaded user and returns true for a valid token', async () => {
    const { guard, jwtService, usersService } = createGuard();
    const { context, request } = createContext('bearer valid-token');
    jwtService.verifyAsync.mockResolvedValueOnce({ sub: user.id });
    usersService.findById.mockResolvedValueOnce(user);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid-token');
    expect(request.user).toBe(user);
  });
});
