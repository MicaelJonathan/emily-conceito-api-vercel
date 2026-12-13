import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  SerializeOptions,
} from '@nestjs/common';
import {
  type UserResponseDto,
  userResponseSchema,
} from '../users/dto/user.response.dto.js';
import { AuthService } from './auth.service.js';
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
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @SerializeOptions({ schema: userResponseSchema })
  register(
    @Body({ schema: registerRequestSchema }) dto: RegisterRequestDto,
  ): Promise<UserResponseDto> {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @SerializeOptions({ schema: loginResponseSchema })
  login(
    @Body({ schema: loginRequestSchema }) dto: LoginRequestDto,
  ): Promise<LoginResponseDto> {
    return this.authService.login(dto);
  }
}
