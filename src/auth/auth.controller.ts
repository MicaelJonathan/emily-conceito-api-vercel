import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  SerializeOptions,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { User } from '../users/entities/user.entity.js';
import {
  type UserResponseDto,
  userResponseSchema,
} from '../users/dto/user.response.dto.js';
import {
  ApiCurrentUserDocumentation,
  ApiLoginDocumentation,
  ApiRegisterDocumentation,
} from './swagger/auth-api-docs.js';
import { AuthService } from './auth.service.js';
import { Auth } from './decorators/auth.decorator.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import {
  type LoginRequestDto,
  loginRequestSchema,
} from './dto/login.request.dto.js';
import {
  type LoginResponseDto,
  loginResponseSchema,
} from './dto/login.response.dto.js';
import {
  type RegisterRequestDto,
  registerRequestSchema,
} from './dto/register.request.dto.js';

@Controller('auth')
@ApiTags('Authentication')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiRegisterDocumentation()
  @SerializeOptions({ schema: userResponseSchema })
  register(
    @Body({ schema: registerRequestSchema }) dto: RegisterRequestDto,
  ): Promise<UserResponseDto> {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiLoginDocumentation()
  @SerializeOptions({ schema: loginResponseSchema })
  login(
    @Body({ schema: loginRequestSchema }) dto: LoginRequestDto,
  ): Promise<LoginResponseDto> {
    return this.authService.login(dto);
  }

  @Get('me')
  @Auth()
  @ApiCurrentUserDocumentation()
  @SerializeOptions({ schema: userResponseSchema })
  me(@CurrentUser() user: User): UserResponseDto {
    return user;
  }
}
