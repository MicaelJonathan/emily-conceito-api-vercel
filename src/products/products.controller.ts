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
  adminProductResponseSchema,
} from './dto/admin-product.response.dto.js';
import {
  type CreateProductRequestDto,
  createProductRequestSchema,
} from './dto/create-product.request.dto.js';
import {
  type ListPublicProductsQueryDto,
  listPublicProductsQuerySchema,
} from './dto/list-public-products.query.dto.js';
import {
  type ProductSlugParamRequestDto,
  productSlugParamRequestSchema,
} from './dto/product-slug-param.request.dto.js';
import {
  type PaginatedPublicProductsResponseDto,
  type PublicProductResponseDto,
  paginatedPublicProductsResponseSchema,
  publicProductResponseSchema,
} from './dto/public-product.response.dto.js';
import {
  type UpdateProductRequestDto,
  updateProductRequestSchema,
} from './dto/update-product.request.dto.js';
import { ProductsService } from './products.service.js';
import {
  ApiCreateProductDocumentation,
  ApiDeleteProductDocumentation,
  ApiGetPublicProductByIdDocumentation,
  ApiGetPublicProductBySlugDocumentation,
  ApiListPublicProductsDocumentation,
  ApiUpdateProductDocumentation,
} from './swagger/products-api-docs.js';

@Controller('products')
@ApiTags('Products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiListPublicProductsDocumentation()
  @SerializeOptions({ schema: paginatedPublicProductsResponseSchema })
  listPublic(
    @Query({ schema: listPublicProductsQuerySchema })
    query: ListPublicProductsQueryDto,
  ): Promise<PaginatedPublicProductsResponseDto> {
    return this.productsService.listPublic(query);
  }

  @Get('slug/:slug')
  @ApiGetPublicProductBySlugDocumentation()
  @SerializeOptions({ schema: publicProductResponseSchema })
  getPublicBySlug(
    @Param({ schema: productSlugParamRequestSchema })
    params: ProductSlugParamRequestDto,
  ): Promise<PublicProductResponseDto> {
    return this.productsService.findPublicBySlug(params.slug);
  }

  @Get(':id')
  @ApiGetPublicProductByIdDocumentation()
  @SerializeOptions({ schema: publicProductResponseSchema })
  getPublicById(
    @Param({ schema: uuidParamRequestSchema }) params: UuidParamRequestDto,
  ): Promise<PublicProductResponseDto> {
    return this.productsService.findPublicById(params.id);
  }

  @Post()
  @Auth(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiCreateProductDocumentation()
  @SerializeOptions({ schema: adminProductResponseSchema })
  create(
    @Body({ schema: createProductRequestSchema }) dto: CreateProductRequestDto,
  ): Promise<AdminProductResponseDto> {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  @Auth(UserRole.ADMIN)
  @ApiUpdateProductDocumentation()
  @SerializeOptions({ schema: adminProductResponseSchema })
  update(
    @Param({ schema: uuidParamRequestSchema }) params: UuidParamRequestDto,
    @Body({ schema: updateProductRequestSchema }) dto: UpdateProductRequestDto,
  ): Promise<AdminProductResponseDto> {
    return this.productsService.update(params.id, dto);
  }

  @Delete(':id')
  @Auth(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiDeleteProductDocumentation()
  async softDelete(
    @Param({ schema: uuidParamRequestSchema }) params: UuidParamRequestDto,
  ): Promise<void> {
    await this.productsService.softDelete(params.id);
  }
}
