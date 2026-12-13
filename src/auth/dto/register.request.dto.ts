import { z } from 'zod';
import {
  type ErrorCode,
  errorCode,
} from '../../common/errors/error-catalog.js';
import { isValidCpf, normalizeCpf } from '../../common/validation/cpf.js';

const requiredOr =
  (invalidCode: ErrorCode) => (issue: { input?: unknown }) =>
    issue.input === undefined || issue.input === null
      ? errorCode('FIELD_REQUIRED')
      : errorCode(invalidCode);

const emailFormatSchema = z.email();

export const registerRequestSchema = z.object({
  name: z
    .string({ error: requiredOr('NAME_INVALID') })
    .trim()
    .refine((value) => value.length >= 2 && value.length <= 120, {
      error: errorCode('NAME_INVALID'),
    }),
  email: z
    .string({ error: requiredOr('EMAIL_INVALID') })
    .trim()
    .toLowerCase()
    .refine(
      (value) =>
        value.length <= 255 && emailFormatSchema.safeParse(value).success,
      { error: errorCode('EMAIL_INVALID') },
    ),
  cpf: z
    .string({ error: requiredOr('CPF_INVALID') })
    .transform(normalizeCpf)
    .refine(isValidCpf, { error: errorCode('CPF_INVALID') }),
  password: z
    .string({ error: requiredOr('VALIDATION_ERROR') })
    .superRefine((value, ctx) => {
      if (value.length < 8) {
        ctx.addIssue({
          code: 'custom',
          message: errorCode('PASSWORD_TOO_SHORT'),
        });
      }
      if (!(/\p{L}/u.test(value) && /\d/.test(value))) {
        ctx.addIssue({
          code: 'custom',
          message: errorCode('PASSWORD_REQUIRES_LETTER_AND_NUMBER'),
        });
      }
      if (Buffer.byteLength(value, 'utf8') > 72) {
        ctx.addIssue({
          code: 'custom',
          message: errorCode('PASSWORD_TOO_LONG'),
        });
      }
    }),
});

export type RegisterRequestDto = z.infer<typeof registerRequestSchema>;
