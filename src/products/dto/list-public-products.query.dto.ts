import { z } from 'zod';
import { errorCode } from '../../common/errors/error-catalog.js';
import { SLUG_REGEX } from '../../common/utils/slugify.js';

export const paginationQueryFields = {
  page: z.coerce
    .number({ error: errorCode('PAGINATION_PAGE_INVALID') })
    .int({ error: errorCode('PAGINATION_PAGE_INVALID') })
    .min(1, { error: errorCode('PAGINATION_PAGE_INVALID') })
    .default(1),
  limit: z.coerce
    .number({ error: errorCode('PAGINATION_LIMIT_INVALID') })
    .int({ error: errorCode('PAGINATION_LIMIT_INVALID') })
    .min(1, { error: errorCode('PAGINATION_LIMIT_INVALID') })
    .max(100, { error: errorCode('PAGINATION_LIMIT_INVALID') })
    .default(20),
};

export const listPublicProductsQuerySchema = z.object({
  ...paginationQueryFields,
  categoryId: z.uuid({ error: errorCode('UUID_INVALID') }).optional(),
  categorySlug: z
    .string({ error: errorCode('SLUG_INVALID') })
    .trim()
    .refine(
      (value) =>
        value.length >= 2 && value.length <= 120 && SLUG_REGEX.test(value),
      { error: errorCode('SLUG_INVALID') },
    )
    .optional(),
  search: z
    .string({ error: errorCode('VALIDATION_ERROR') })
    .trim()
    .min(1, { error: errorCode('VALIDATION_ERROR') })
    .max(160, { error: errorCode('VALIDATION_ERROR') })
    .optional(),
});

export type ListPublicProductsQueryDto = z.infer<
  typeof listPublicProductsQuerySchema
>;
