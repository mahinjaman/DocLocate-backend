import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import { authenticate, authorize } from '../middleware/auth';
import {
  createUserSchema,
  updateUserSchema,
  userIdParamSchema,
} from '../validators/user.validators';

const router = Router();

// All user-management routes require an authenticated admin.
router.use(authenticate, authorize('admin'));

router.get('/', asyncHandler(userController.list));

router.post('/', validate({ body: createUserSchema }), asyncHandler(userController.create));

router.patch(
  '/:id',
  validate({ params: userIdParamSchema, body: updateUserSchema }),
  asyncHandler(userController.update),
);

router.delete(
  '/:id',
  validate({ params: userIdParamSchema }),
  asyncHandler(userController.remove),
);

export { router as userRouter };
