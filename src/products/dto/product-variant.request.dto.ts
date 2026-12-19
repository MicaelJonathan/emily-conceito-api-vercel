import { z } from 'zod';
import {
  type ErrorCode,
  errorCode,
} from '../../common/errors/error-catalog.js';

const requiredOr =
  (invalidCode: ErrorCode) => (issue: { input?: unknown }) =>
    issue.input === undefined || issue.input === null
      ? errorCode('FIELD_REQUIRED')
      : errorCode(invalidCode);

const centsSchema = z
  .number({ error: errorCode('PRICE_INVALID') })
  .int({ error: errorCode('PRICE_INVALID') })
  .min(0, { error: errorCode('PRICE_INVALID') });

const productVariantFields = {
  sku: z
    .string({ error: requiredOr('VALIDATION_ERROR') })
    .trim()
    .min(1, { error: errorCode('FIELD_REQUIRED') })
    .max(64, { error: errorCode('VALIDATION_ERROR') }),
  color: z
    .string({ error: requiredOr('VALIDATION_ERROR') })
    .trim()
    .min(1, { error: errorCode('FIELD_REQUIRED') })
    .max(60, { error: errorCode('VALIDATION_ERROR') }),
  size: z
    .string({ error: requiredOr('VALIDATION_ERROR') })
    .trim()
    .min(1, { error: errorCode('FIELD_REQUIRED') })
    .max(40, { error: errorCode('VALIDATION_ERROR') }),
  price: z
    .number({ error: requiredOr('PRICE_INVALID') })
    .int({ error: errorCode('PRICE_INVALID') })
    .min(0, { error: errorCode('PRICE_INVALID') }),
  compareAtPrice: centsSchema.nullable().optional(),
  costPrice: centsSchema.nullable().optional(),
  stock: z
    .number({ error: requiredOr('STOCK_INVALID') })
    .int({ error: errorCode('STOCK_INVALID') })
    .min(0, { error: errorCode('STOCK_INVALID') }),
};

function refineCompareAtPrice(
  value: { price: number; compareAtPrice?: number | null },
  ctx: z.RefinementCtx,
): void {
  if (
    value.compareAtPrice !== undefined &&
    value.compareAtPrice !== null &&
    value.compareAtPrice <= value.price
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['compareAtPrice'],
      message: errorCode('COMPARE_AT_PRICE_INVALID'),
    });
  }
}

export const createProductVariantSchema =
  z.object(productVariantFields).superRefine(refineCompareAtPrice);

export const upsertProductVariantSchema = z
  .object({
    id: z.uuid({ error: errorCode('UUID_INVALID') }).optional(),
    ...productVariantFields,
  })
  .superRefine(refineCompareAtPrice);

export type CreateProductVariantDto = z.infer<
  typeof createProductVariantSchema
>;
export type UpsertProductVariantDto = z.infer<
  typeof upsertProductVariantSchema
>;
