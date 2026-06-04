import { z } from 'zod';

export const createReviewSchema = z.object({
  author: z.string().min(2, 'Your name is required').trim(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(3, 'Please write a short comment').max(1000).trim(),
});

export const listReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type ListReviewsQuery = z.infer<typeof listReviewsQuerySchema>;
