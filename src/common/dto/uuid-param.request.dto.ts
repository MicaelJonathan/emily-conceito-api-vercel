import { z } from 'zod';
import { errorCode } from '../errors/error-catalog.js';

export const uuidParamRequestSchema = z.object({
  id: z.uuid({ error: errorCode('UUID_INVALID') }),
});

export type UuidParamRequestDto = z.infer<typeof uuidParamRequestSchema>;
