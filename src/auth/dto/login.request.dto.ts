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

export const loginRequestSchema = z.object({
  email: z
    .string({ error: requiredOr('VALIDATION_ERROR') })
    .trim()
    .toLowerCase()
    .min(1, { error: errorCode('FIELD_REQUIRED') }),
  password: z
    .string({ error: requiredOr('VALIDATION_ERROR') })
    .min(1, { error: errorCode('FIELD_REQUIRED') }),
});

export type LoginRequestDto = z.infer<typeof loginRequestSchema>;
