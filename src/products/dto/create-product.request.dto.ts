import { z } from 'zod';
import {
  type ErrorCode,
  errorCode,
} from '../../common/errors/error-catalog.js';
import { SLUG_REGEX } from '../../common/utils/slugify.js';
import { ProductOrigin } from '../enums/product-origin.enum.js';
import { ProductStatus } from '../enums/product-status.enum.js';
import { ProductUnit } from '../enums/product-unit.enum.js';
import { createProductVariantSchema } from './product-variant.request.dto.js';

const requiredOr =
  (invalidCode: ErrorCode) => (issue: { input?: unknown }) =>
    issue.input === undefined || issue.input === null
      ? errorCode('FIELD_REQUIRED')
      : errorCode(invalidCode);

export const productImageUrlSchema = z
  .url({
    protocol: /^https?$/,
    error: errorCode('URL_INVALID'),
  })
  .max(500, { error: errorCode('URL_INVALID') });

export const productSlugSchema = z
  .string({ error: errorCode('SLUG_INVALID') })
  .trim()
  .refine(
    (value) =>
      value.length >= 2 && value.length <= 180 && SLUG_REGEX.test(value),
    { error: errorCode('SLUG_INVALID') },
  );

export const productNcmSchema = z
  .string({ error: errorCode('NCM_INVALID') })
  .regex(/^\d{8}$/, { error: errorCode('NCM_INVALID') });

export const productOriginSchema = z.enum(ProductOrigin, {
  error: errorCode('ORIGIN_INVALID'),
});

export const productUnitSchema = z.enum(ProductUnit, {
  error: errorCode('UNIT_INVALID'),
});

export const productCfopSchema = z
  .string({ error: errorCode('CFOP_INVALID') })
  .regex(/^\d{4}$/, { error: errorCode('CFOP_INVALID') });

export const productCestSchema = z
  .string({ error: errorCode('CEST_INVALID') })
  .regex(/^\d{7}$/, { error: errorCode('CEST_INVALID') });

export const shippingDimensionSchema = z
  .number({ error: errorCode('SHIPPING_DIMENSION_INVALID') })
  .int({ error: errorCode('SHIPPING_DIMENSION_INVALID') })
  .min(1, { error: errorCode('SHIPPING_DIMENSION_INVALID') });

export const createProductRequestSchema = z.object({
  name: z
    .string({ error: requiredOr('VALIDATION_ERROR') })
    .trim()
    .min(2, { error: errorCode('VALIDATION_ERROR') })
    .max(160, { error: errorCode('VALIDATION_ERROR') }),
  slug: productSlugSchema.optional(),
  description: z
    .string({ error: requiredOr('VALIDATION_ERROR') })
    .trim()
    .min(1, { error: errorCode('FIELD_REQUIRED') })
    .max(10000, { error: errorCode('VALIDATION_ERROR') }),
  brand: z
    .string({ error: requiredOr('VALIDATION_ERROR') })
    .trim()
    .min(1, { error: errorCode('FIELD_REQUIRED') })
    .max(120, { error: errorCode('VALIDATION_ERROR') }),
  status: z
    .enum(ProductStatus, { error: errorCode('VALIDATION_ERROR') })
    .optional(),
  categoryIds: z
    .array(z.uuid({ error: errorCode('UUID_INVALID') }), {
      error: requiredOr('VALIDATION_ERROR'),
    })
    .min(1, { error: errorCode('ARRAY_MIN_ONE') }),
  images: z
    .array(productImageUrlSchema, { error: requiredOr('VALIDATION_ERROR') })
    .min(1, { error: errorCode('ARRAY_MIN_ONE') }),
  variants: z
    .array(createProductVariantSchema, {
      error: requiredOr('VALIDATION_ERROR'),
    })
    .min(1, { error: errorCode('ARRAY_MIN_ONE') }),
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

export type CreateProductRequestDto = z.infer<
  typeof createProductRequestSchema
>;
