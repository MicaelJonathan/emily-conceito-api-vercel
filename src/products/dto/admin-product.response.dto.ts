import { z } from 'zod';
import { paginationMetaResponseSchema } from '../../common/dto/pagination-meta.response.dto.js';
import { ProductOrigin } from '../enums/product-origin.enum.js';
import { ProductStatus } from '../enums/product-status.enum.js';
import { ProductUnit } from '../enums/product-unit.enum.js';

export const productCategoryResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
});

export const productImageResponseSchema = z.object({
  id: z.string(),
  url: z.string(),
  position: z.number(),
});

export const adminProductVariantResponseSchema = z.object({
  id: z.string(),
  sku: z.string(),
  color: z.string(),
  size: z.string(),
  price: z.number(),
  compareAtPrice: z.number().nullable(),
  costPrice: z.number().nullable(),
  stock: z.number(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const adminProductResponseSchema = z.object({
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
  variants: z.array(adminProductVariantResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const paginatedAdminProductsResponseSchema = z.object({
  items: z.array(adminProductResponseSchema),
  meta: paginationMetaResponseSchema,
});

export type AdminProductResponseDto = z.infer<
  typeof adminProductResponseSchema
>;
export type PaginatedAdminProductsResponseDto = z.infer<
  typeof paginatedAdminProductsResponseSchema
>;
