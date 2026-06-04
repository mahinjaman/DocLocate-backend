import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

const role = z.enum(['admin', 'editor']);

/**
 * Admin creating a new user — email is set here and only here.
 */
export const createUserSchema = z.object({
  email: z.string().email('A valid email is required'),
  name: z.string().min(1, 'Name is required').trim(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: role.default('editor'),
});

/**
 * Admin updating an existing user. Email is intentionally omitted —
 * it cannot be changed after creation.
 */
export const updateUserSchema = z
  .object({
    name: z.string().min(1).trim().optional(),
    password: z.string().min(8, 'Password must be at least 8 characters').optional(),
    role: role.optional(),
  })
  .strict();

/**
 * A user editing their own profile: name and/or password only.
 */
export const updateProfileSchema = z
  .object({
    name: z.string().min(1).trim().optional(),
    password: z.string().min(8, 'Password must be at least 8 characters').optional(),
  })
  .strict();

export const userIdParamSchema = z.object({
  id: objectId,
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
