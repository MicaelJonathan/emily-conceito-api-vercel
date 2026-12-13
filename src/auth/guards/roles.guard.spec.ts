import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticationException } from '../../common/errors/exceptions/authentication.exception.js';
import { AuthorizationException } from '../../common/errors/exceptions/authorization.exception.js';
import type { User } from '../../users/entities/user.entity.js';
import { UserRole } from '../../users/user-role.enum.js';
import { RolesGuard } from './roles.guard.js';

function createUser(role: UserRole): User {
  return {
    id: 'user-uuid-1',
    name: 'Emily Silva',
    email: 'emily@example.com',
    cpf: '52998224725',
    passwordHash: 'hidden',
    role,
    createdAt: new Date('2026-12-13T18:00:00.000Z'),
    updatedAt: new Date('2026-12-13T18:00:00.000Z'),
  };
}

function createContext(user?: User) {
  const request = { user };
  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
    getHandler: () => 'handler',
    getClass: () => 'class',
  } as unknown as ExecutionContext;

  return context;
}

describe('RolesGuard', () => {
  it('allows the request when no roles are required', () => {
    const reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValueOnce(undefined);
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('allows the request when the required role list is empty', () => {
    const reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValueOnce([]);
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('allows an authenticated user whose role is in the required list', () => {
    const reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValueOnce([
      UserRole.ADMIN,
    ]);
    const guard = new RolesGuard(reflector);

    expect(
      guard.canActivate(createContext(createUser(UserRole.ADMIN))),
    ).toBe(true);
  });

  it('rejects a non-matching role with FORBIDDEN', () => {
    const reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValueOnce([
      UserRole.ADMIN,
    ]);
    const guard = new RolesGuard(reflector);

    expect(() =>
      guard.canActivate(createContext(createUser(UserRole.CUSTOMER))),
    ).toThrow(new AuthorizationException('FORBIDDEN'));
  });

  it('rejects a missing user when roles are required with UNAUTHORIZED', () => {
    const reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValueOnce([
      UserRole.ADMIN,
    ]);
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createContext())).toThrow(
      new AuthenticationException('UNAUTHORIZED'),
    );
  });
});
