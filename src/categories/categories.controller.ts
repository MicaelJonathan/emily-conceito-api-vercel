import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  SerializeOptions,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Auth } from '../auth/decorators/auth.decorator.js';
import {
  type UuidParamRequestDto,
  uuidParamRequestSchema,
} from '../common/dto/uuid-param.request.dto.js';
import { UserRole } from '../users/user-role.enum.js';
import { CategoriesService } from './categories.service.js';
import {
  type CategoryListResponseDto,
  type CategoryResponseDto,
  categoryResponseSchema,
} from './dto/category.response.dto.js';
import {
  type CreateCategoryRequestDto,
  createCategoryRequestSchema,
} from './dto/create-category.request.dto.js';
import {
  type UpdateCategoryRequestDto,
  updateCategoryRequestSchema,
} from './dto/update-category.request.dto.js';
import {
  ApiCreateCategoryDocumentation,
  ApiDeleteCategoryDocumentation,
  ApiListCategoriesDocumentation,
  ApiUpdateCategoryDocumentation,
} from './swagger/categories-api-docs.js';

@Controller('categories')
@ApiTags('Categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiListCategoriesDocumentation()
  @SerializeOptions({ schema: categoryResponseSchema })
  findAll(): Promise<CategoryListResponseDto> {
    return this.categoriesService.findAll();
  }

  @Post()
  @Auth(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiCreateCategoryDocumentation()
  @SerializeOptions({ schema: categoryResponseSchema })
  create(
    @Body({ schema: createCategoryRequestSchema })
    dto: CreateCategoryRequestDto,
  ): Promise<CategoryResponseDto> {
    return this.categoriesService.create(dto);
  }

  @Patch(':id')
  @Auth(UserRole.ADMIN)
  @ApiUpdateCategoryDocumentation()
  @SerializeOptions({ schema: categoryResponseSchema })
  update(
    @Param({ schema: uuidParamRequestSchema }) params: UuidParamRequestDto,
    @Body({ schema: updateCategoryRequestSchema })
    dto: UpdateCategoryRequestDto,
  ): Promise<CategoryResponseDto> {
    return this.categoriesService.update(params.id, dto);
  }

  @Delete(':id')
  @Auth(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiDeleteCategoryDocumentation()
  async remove(
    @Param({ schema: uuidParamRequestSchema }) params: UuidParamRequestDto,
  ): Promise<void> {
    await this.categoriesService.remove(params.id);
  }
}
