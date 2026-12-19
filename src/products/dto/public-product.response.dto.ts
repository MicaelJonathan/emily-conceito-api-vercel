import { z } from 'zod';
import { paginationMetaResponseSchema } from '../../common/dto/pagination-meta.response.dto.js';
import { ProductOrigin } from '../enums/product-origin.enum.js';
import { ProductStatus } from '../enums/product-status.enum.js';
import { ProductUnit } from '../enums/product-unit.enum.js';
import {
  productCategoryResponseSchema,
  productImageResponseSchema,
} from './admin-product.response.dto.js';

export const publicProductVariantResponseSchema = z.object({
  id: z.string(),
  sku: z.string(),
  color: z.string(),
  size: z.string(),
  price: z.number(),
  compareAtPrice: z.number().nullable(),
  stock: z.number(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const publicProductResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  brand: z.string(),
  status: z.enum(ProductStatus),
  ncm: z.string().nullable(),
  origin: z.enum(ProductOrigin).nullable(),
  unit: z.enum(ProductUnit).nullable(),
  cfop: z.string().nullable(),
  cest: z.string().nullable(),
  weight: z.number().nullable(),
  height: z.number().nullable(),
  width: z.number().nullable(),
  length: z.number().nullable(),
  categories: z.array(productCategoryResponseSchema),
  images: z.array(productImageResponseSchema),
  variants: z.array(publicProductVariantResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const paginatedPublicProductsResponseSchema = z.object({
  items: z.array(publicProductResponseSchema),
  meta: paginationMetaResponseSchema,
});

export type PublicProductResponseDto = z.infer<
  typeof publicProductResponseSchema
>;
export type PaginatedPublicProductsResponseDto = z.infer<
  typeof paginatedPublicProductsResponseSchema
>;
