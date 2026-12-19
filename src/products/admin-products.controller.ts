import {
  Controller,
  Get,
  Param,
  Query,
  SerializeOptions,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Auth } from '../auth/decorators/auth.decorator.js';
import {
  type UuidParamRequestDto,
  uuidParamRequestSchema,
} from '../common/dto/uuid-param.request.dto.js';
import { UserRole } from '../users/user-role.enum.js';
import {
  type AdminProductResponseDto,
  type PaginatedAdminProductsResponseDto,
  adminProductResponseSchema,
  paginatedAdminProductsResponseSchema,
} from './dto/admin-product.response.dto.js';
import {
  type ListAdminProductsQueryDto,
  listAdminProductsQuerySchema,
} from './dto/list-admin-products.query.dto.js';
import { ProductsService } from './products.service.js';
import {
  ApiGetAdminProductByIdDocumentation,
  ApiListAdminProductsDocumentation,
} from './swagger/products-api-docs.js';

@Controller('admin/products')
@Auth(UserRole.ADMIN)
@ApiTags('Admin Products')
export class AdminProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiListAdminProductsDocumentation()
  @SerializeOptions({ schema: paginatedAdminProductsResponseSchema })
  listAdmin(
    @Query({ schema: listAdminProductsQuerySchema })
    query: ListAdminProductsQueryDto,
  ): Promise<PaginatedAdminProductsResponseDto> {
    return this.productsService.listAdmin(query);
  }

  @Get(':id')
  @ApiGetAdminProductByIdDocumentation()
  @SerializeOptions({ schema: adminProductResponseSchema })
  getAdminById(
    @Param({ schema: uuidParamRequestSchema }) params: UuidParamRequestDto,
  ): Promise<AdminProductResponseDto> {
    return this.productsService.findAdminById(params.id);
  }
}
