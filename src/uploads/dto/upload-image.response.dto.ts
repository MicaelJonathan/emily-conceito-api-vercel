import { z } from 'zod';

export const uploadImageResponseSchema = z.object({
  url: z.string(),
  publicId: z.string(),
});

export type UploadImageResponseDto = z.infer<typeof uploadImageResponseSchema>;
