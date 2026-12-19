import { z } from 'zod';
import { errorCode } from '../../common/errors/error-catalog.js';
import { ProductStatus } from '../enums/product-status.enum.js';
import {
  productCestSchema,
  productCfopSchema,
  productImageUrlSchema,
  productNcmSchema,
  productOriginSchema,
  productSlugSchema,
  productUnitSchema,
  shippingDimensionSchema,
} from './create-product.request.dto.js';
import { upsertProductVariantSchema } from './product-variant.request.dto.js';

export const updateProductRequestSchema = z.object({
  name: z
    .string({ error: errorCode('VALIDATION_ERROR') })
    .trim()
    .min(2, { error: errorCode('VALIDATION_ERROR') })
    .max(160, { error: errorCode('VALIDATION_ERROR') })
    .optional(),
  slug: productSlugSchema.optional(),
  description: z
    .string({ error: errorCode('VALIDATION_ERROR') })
    .trim()
    .min(1, { error: errorCode('FIELD_REQUIRED') })
    .max(10000, { error: errorCode('VALIDATION_ERROR') })
    .optional(),
  brand: z
    .string({ error: errorCode('VALIDATION_ERROR') })
    .trim()
    .min(1, { error: errorCode('FIELD_REQUIRED') })
    .max(120, { error: errorCode('VALIDATION_ERROR') })
    .optional(),
  status: z
    .enum(ProductStatus, { error: errorCode('VALIDATION_ERROR') })
    .optional(),
  categoryIds: z
    .array(z.uuid({ error: errorCode('UUID_INVALID') }), {
      error: errorCode('VALIDATION_ERROR'),
    })
    .min(1, { error: errorCode('ARRAY_MIN_ONE') })
    .optional(),
  images: z
    .array(productImageUrlSchema, { error: errorCode('VALIDATION_ERROR') })
    .min(1, { error: errorCode('ARRAY_MIN_ONE') })
    .optional(),
  variants: z
    .array(upsertProductVariantSchema, { error: errorCode('VALIDATION_ERROR') })
    .min(1, { error: errorCode('ARRAY_MIN_ONE') })
    .optional(),
  ncm: productNcmSchema.nullable().optional(),
  origin: productOriginSchema.nullable().optional(),
  unit: productUnitSchema.nullable().optional(),
  cfop: productCfopSchema.nullable().optional(),
  cest: productCestSchema.nullable().optional(),
  weight: shippingDimensionSchema.nullable().optional(),
  height: shippingDimensionSchema.nullable().optional(),
  width: shippingDimensionSchema.nullable().optional(),
  length: shippingDimensionSchema.nullable().optional(),
});

export type UpdateProductRequestDto = z.infer<
  typeof updateProductRequestSchema
>;
