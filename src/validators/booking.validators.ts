import { z } from 'zod';
import { BOOKING_STATUSES } from '../models/Booking';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const createBookingSchema = z.object({
  clinic: objectId,
  // Indexes into the clinic's services array — resolved & priced server-side.
  serviceIndexes: z.array(z.number().int().min(0)).min(1, 'Select at least one service'),
  customer: z.object({
    name: z.string().min(2, 'Name is required').trim(),
    phone: z.string().min(5, 'A valid phone number is required').trim(),
    email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  }),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:mm'),
  notes: z.string().trim().max(500).optional(),
});

/**
 * Admin editing a booking. Services/items and totals are not editable here;
 * the schedule, status, notes and customer contact details are.
 */
export const updateBookingSchema = z
  .object({
    status: z.enum(BOOKING_STATUSES as unknown as [string, ...string[]]).optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:mm').optional(),
    notes: z.string().trim().max(500).optional(),
    customer: z
      .object({
        name: z.string().min(2, 'Name is required').trim().optional(),
        phone: z.string().min(5, 'A valid phone number is required').trim().optional(),
        email: z.string().email('Enter a valid email').optional().or(z.literal('')),
      })
      .optional(),
  })
  .strict();

export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;

export const bookingIdParamSchema = z.object({
  id: objectId,
});

export const listBookingsQuerySchema = z.object({
  status: z.enum(BOOKING_STATUSES as unknown as [string, ...string[]]).optional(),
  clinic: objectId.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
