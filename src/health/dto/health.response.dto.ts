import { z } from 'zod';

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
});

export type HealthResponseDto = z.infer<typeof healthResponseSchema>;
