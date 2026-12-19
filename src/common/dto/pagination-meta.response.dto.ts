import { z } from 'zod';

export const paginationMetaResponseSchema = z.object({
  page: z.number(),
  limit: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

export type PaginationMetaResponseDto = z.infer<
  typeof paginationMetaResponseSchema
>;
