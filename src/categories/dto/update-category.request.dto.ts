import { z } from 'zod';
import { errorCode } from '../../common/errors/error-catalog.js';
import { SLUG_REGEX } from '../../common/utils/slugify.js';

export const updateCategoryRequestSchema = z.object({
  name: z
    .string({ error: errorCode('NAME_INVALID') })
    .trim()
    .refine((value) => value.length >= 2 && value.length <= 100, {
      error: errorCode('NAME_INVALID'),
    })
    .optional(),
  slug: z
    .string({ error: errorCode('SLUG_INVALID') })
    .trim()
    .refine(
      (value) =>
        value.length >= 2 && value.length <= 120 && SLUG_REGEX.test(value),
      { error: errorCode('SLUG_INVALID') },
    )
    .optional(),
});

export type UpdateCategoryRequestDto = z.infer<
  typeof updateCategoryRequestSchema
>;
