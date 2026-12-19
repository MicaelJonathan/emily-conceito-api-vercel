import { z } from 'zod';
import {
  type ErrorCode,
  errorCode,
} from '../../common/errors/error-catalog.js';
import { SLUG_REGEX } from '../../common/utils/slugify.js';

const requiredOr =
  (invalidCode: ErrorCode) => (issue: { input?: unknown }) =>
    issue.input === undefined || issue.input === null
      ? errorCode('FIELD_REQUIRED')
      : errorCode(invalidCode);

export const createCategoryRequestSchema = z.object({
  name: z
    .string({ error: requiredOr('NAME_INVALID') })
    .trim()
    .refine((value) => value.length >= 2 && value.length <= 100, {
      error: errorCode('NAME_INVALID'),
    }),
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

export type CreateCategoryRequestDto = z.infer<
  typeof createCategoryRequestSchema
>;
