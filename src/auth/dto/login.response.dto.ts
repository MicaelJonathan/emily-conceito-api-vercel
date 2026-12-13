import { z } from 'zod';

export const loginResponseSchema = z.object({
  accessToken: z.string().min(1),
});

export type LoginResponseDto = z.infer<typeof loginResponseSchema>;
