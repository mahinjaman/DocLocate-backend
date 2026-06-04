import { z } from 'zod';

const localizedString = z.object({
  en: z.string().min(1, 'English value is required').trim(),
  ar: z.string().min(1, 'Arabic value is required').trim(),
});

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const createCategorySchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase, alphanumeric and hyphenated'),
  name: localizedString,
  icon: z.string().trim().optional(),
  order: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const categoryIdParamSchema = z.object({
  id: objectId,
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
