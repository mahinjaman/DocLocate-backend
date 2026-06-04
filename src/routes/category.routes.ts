import { Router } from 'express';
import { categoryController } from '../controllers/category.controller';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import { authenticate, authorize } from '../middleware/auth';
import {
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validators';

const router = Router();

/* ───────────────── Public ───────────────── */
// Used by the portal filter bar and the dashboard dropdown.
router.get('/', asyncHandler(categoryController.list));

/* ───────────────── Protected admin ───────────────── */
router.get(
  '/all',
  authenticate,
  authorize('admin', 'editor'),
  asyncHandler(categoryController.listAll),
);

router.post(
  '/',
  authenticate,
  authorize('admin', 'editor'),
  validate({ body: createCategorySchema }),
  asyncHandler(categoryController.create),
);

router.patch(
  '/:id',
  authenticate,
  authorize('admin', 'editor'),
  validate({ params: categoryIdParamSchema, body: updateCategorySchema }),
  asyncHandler(categoryController.update),
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validate({ params: categoryIdParamSchema }),
  asyncHandler(categoryController.remove),
);

export { router as categoryRouter };
