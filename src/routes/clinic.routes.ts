import { Router } from 'express';
import { clinicController } from '../controllers/clinic.controller';
import { reviewController } from '../controllers/review.controller';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import { authenticate, authorize } from '../middleware/auth';
import {
  clinicIdParamSchema,
  createClinicSchema,
  listClinicsQuerySchema,
  updateClinicSchema,
} from '../validators/clinic.validators';
import {
  createReviewSchema,
  listReviewsQuerySchema,
} from '../validators/review.validators';

const router = Router();

/* ───────────────── Public routes ───────────────── */
router.get(
  '/',
  validate({ query: listClinicsQuerySchema }),
  asyncHandler(clinicController.list),
);

router.get('/promoted', asyncHandler(clinicController.listPromoted));

router.get(
  '/:id',
  validate({ params: clinicIdParamSchema }),
  asyncHandler(clinicController.getById),
);

// Reviews (public read + create) nested under a clinic.
router.get(
  '/:id/reviews',
  validate({ params: clinicIdParamSchema, query: listReviewsQuerySchema }),
  asyncHandler(reviewController.list),
);

router.post(
  '/:id/reviews',
  validate({ params: clinicIdParamSchema, body: createReviewSchema }),
  asyncHandler(reviewController.create),
);

/* ───────────────── Protected admin routes ───────────────── */
router.post(
  '/',
  authenticate,
  authorize('admin', 'editor'),
  validate({ body: createClinicSchema }),
  asyncHandler(clinicController.create),
);

router.patch(
  '/:id',
  authenticate,
  authorize('admin', 'editor'),
  validate({ params: clinicIdParamSchema, body: updateClinicSchema }),
  asyncHandler(clinicController.update),
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validate({ params: clinicIdParamSchema }),
  asyncHandler(clinicController.remove),
);

export { router as clinicRouter };
