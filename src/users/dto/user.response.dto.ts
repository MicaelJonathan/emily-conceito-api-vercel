import { z } from 'zod';
import { UserRole } from '../user-role.enum.js';

export const userResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(UserRole),
  createdAt: z.date(),
});

export type UserResponseDto = z.infer<typeof userResponseSchema>;
