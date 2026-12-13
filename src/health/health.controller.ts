import { Controller, Get, SerializeOptions } from '@nestjs/common';
import {
  type HealthResponseDto,
  healthResponseSchema,
} from './dto/health.response.dto.js';

@Controller()
export class HealthController {
  @Get(['', 'health'])
  @SerializeOptions({ schema: healthResponseSchema })
  check(): HealthResponseDto {
    return { status: 'ok' };
  }
}
