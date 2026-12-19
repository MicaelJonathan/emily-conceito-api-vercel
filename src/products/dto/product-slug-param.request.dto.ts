import { z } from 'zod';
import { errorCode } from '../../common/errors/error-catalog.js';
import { SLUG_REGEX } from '../../common/utils/slugify.js';

export const productSlugParamRequestSchema = z.object({
  slug: z
    .string({ error: errorCode('SLUG_INVALID') })
    .refine(
      (value) =>
        value.length >= 2 && value.length <= 180 && SLUG_REGEX.test(value),
      { error: errorCode('SLUG_INVALID') },
    ),
});

export type ProductSlugParamRequestDto = z.infer<
  typeof productSlugParamRequestSchema
>;
