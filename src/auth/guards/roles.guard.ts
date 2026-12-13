import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticationException } from '../../common/errors/exceptions/authentication.exception.js';
import { AuthorizationException } from '../../common/errors/exceptions/authorization.exception.js';
import type { User } from '../../users/entities/user.entity.js';
import type { UserRole } from '../../users/user-role.enum.js';
import { ROLES_KEY } from '../decorators/auth.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<
      UserRole[] | undefined
    >(ROLES_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: User }>();
    if (!request.user) {
      throw new AuthenticationException('UNAUTHORIZED');
    }

    if (!requiredRoles.includes(request.user.role)) {
      throw new AuthorizationException('FORBIDDEN');
    }

    return true;
  }
}
