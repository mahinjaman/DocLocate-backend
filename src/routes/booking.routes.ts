import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import { authenticate, authorize } from '../middleware/auth';
import {
  bookingIdParamSchema,
  createBookingSchema,
  listBookingsQuerySchema,
  updateBookingSchema,
} from '../validators/booking.validators';

const router = Router();

/* ───────────────── Public ───────────────── */
// A visitor on the portal creates an appointment request.
router.post('/', validate({ body: createBookingSchema }), asyncHandler(bookingController.create));

/* ───────────────── Protected admin ───────────────── */
router.get(
  '/',
  authenticate,
  authorize('admin', 'editor'),
  validate({ query: listBookingsQuerySchema }),
  asyncHandler(bookingController.list),
);

router.patch(
  '/:id',
  authenticate,
  authorize('admin', 'editor'),
  validate({ params: bookingIdParamSchema, body: updateBookingSchema }),
  asyncHandler(bookingController.update),
);

export { router as bookingRouter };
