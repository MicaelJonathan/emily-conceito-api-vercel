import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { JwtService, TokenExpiredError } from '@nestjs/jwt';
import { AuthenticationException } from '../../common/errors/exceptions/authentication.exception.js';
import { UsersService } from '../../users/users.service.js';
import type { AuthenticatedRequest } from '../types/authenticated-request.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request.headers.authorization);

    let payload: { sub?: unknown };
    try {
      payload = await this.jwtService.verifyAsync<{ sub?: unknown }>(token);
    } catch (err) {
      if (err instanceof TokenExpiredError) {
        throw new AuthenticationException('TOKEN_EXPIRED');
      }
      throw new AuthenticationException('TOKEN_INVALID');
    }

    if (typeof payload?.sub !== 'string' || payload.sub.length === 0) {
      throw new AuthenticationException('TOKEN_INVALID');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new AuthenticationException('TOKEN_INVALID');
    }

    request.user = user;
    return true;
  }

  private extractBearerToken(authorization: string | undefined): string {
    const parts = authorization?.trim().split(/\s+/) ?? [];
    const [scheme, token] = parts;

    if (
      parts.length !== 2 ||
      !scheme ||
      !/^Bearer$/i.test(scheme) ||
      token.length === 0
    ) {
      throw new AuthenticationException('UNAUTHORIZED');
    }

    return token;
  }
}
