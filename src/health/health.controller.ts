import { Controller, Get, SerializeOptions } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApiHealthCheckDocumentation } from './swagger/health-api-docs.js';
import {
  type HealthResponseDto,
  healthResponseSchema,
} from './dto/health.response.dto.js';

@Controller()
@ApiTags('Health')
export class HealthController {
  @Get('health')
  @ApiHealthCheckDocumentation()
  @SerializeOptions({ schema: healthResponseSchema })
  check(): HealthResponseDto {
    return { status: 'ok' };
  }
}
