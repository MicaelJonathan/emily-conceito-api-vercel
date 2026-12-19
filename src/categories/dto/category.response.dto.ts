import { z } from 'zod';

export const categoryResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const categoryListResponseSchema = z.array(categoryResponseSchema);

export type CategoryResponseDto = z.infer<typeof categoryResponseSchema>;
export type CategoryListResponseDto = z.infer<
  typeof categoryListResponseSchema
>;
