import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { userController } from '../controllers/user.controller';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { loginSchema } from '../validators/auth.validators';
import { updateProfileSchema } from '../validators/user.validators';

const router = Router();

router.post('/login', validate({ body: loginSchema }), asyncHandler(authController.login));
router.get('/me', authenticate, asyncHandler(authController.me));

// Self-service profile update (name / password only — never email).
router.patch(
  '/profile',
  authenticate,
  validate({ body: updateProfileSchema }),
  asyncHandler(userController.updateProfile),
);

export { router as authRouter };
