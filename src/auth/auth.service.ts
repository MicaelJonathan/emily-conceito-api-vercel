import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { ErrorDetail } from '../common/errors/error-response.js';
import { AuthenticationException } from '../common/errors/exceptions/authentication.exception.js';
import { ResourceConflictException } from '../common/errors/exceptions/resource-conflict.exception.js';
import type { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import type { LoginRequestDto } from './dto/login.request.dto.js';
import type { LoginResponseDto } from './dto/login.response.dto.js';
import type { RegisterRequestDto } from './dto/register.request.dto.js';
import { PasswordHasherService } from './password-hasher.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHasher: PasswordHasherService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterRequestDto): Promise<User> {
    const conflicts = await this.usersService.findConflicts(dto.email, dto.cpf);
    const conflictErrors: ErrorDetail[] = [];

    if (conflicts.emailExists) {
      conflictErrors.push({ field: 'email', code: 'EMAIL_ALREADY_EXISTS' });
    }
    if (conflicts.cpfExists) {
      conflictErrors.push({ field: 'cpf', code: 'CPF_ALREADY_EXISTS' });
    }
    if (conflictErrors.length > 0) {
      throw new ResourceConflictException(conflictErrors);
    }

    const passwordHash = await this.passwordHasher.hash(dto.password);
    return this.usersService.create({
      name: dto.name,
      email: dto.email,
      cpf: dto.cpf,
      passwordHash,
    });
  }

  async login(dto: LoginRequestDto): Promise<LoginResponseDto> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    const isPasswordValid = await this.passwordHasher.verify(
      dto.password,
      user?.passwordHash ?? null,
    );

    if (!user || !isPasswordValid) {
      throw new AuthenticationException('INVALID_CREDENTIALS');
    }

    const accessToken = await this.jwtService.signAsync({ sub: user.id });
    return { accessToken };
  }
}
