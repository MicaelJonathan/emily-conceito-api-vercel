import { z } from 'zod';
import { errorCode } from '../../common/errors/error-catalog.js';
import { ProductStatus } from '../enums/product-status.enum.js';
import { paginationQueryFields } from './list-public-products.query.dto.js';

export const listAdminProductsQuerySchema = z.object({
  ...paginationQueryFields,
  status: z
    .enum(ProductStatus, { error: errorCode('PRODUCT_STATUS_INVALID') })
    .optional(),
  categoryId: z.uuid({ error: errorCode('UUID_INVALID') }).optional(),
  search: z
    .string({ error: errorCode('VALIDATION_ERROR') })
    .trim()
    .min(1, { error: errorCode('VALIDATION_ERROR') })
    .max(160, { error: errorCode('VALIDATION_ERROR') })
    .optional(),
});

export type ListAdminProductsQueryDto = z.infer<
  typeof listAdminProductsQuerySchema
>;
