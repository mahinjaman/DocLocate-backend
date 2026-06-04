import { Router } from 'express';
import { clinicRouter } from './clinic.routes';
import { categoryRouter } from './category.routes';
import { authRouter } from './auth.routes';
import { userRouter } from './user.routes';
import { bookingRouter } from './booking.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', uptime: process.uptime() } });
});

router.use('/auth', authRouter);
router.use('/users', userRouter);
router.use('/categories', categoryRouter);
router.use('/clinics', clinicRouter);
router.use('/bookings', bookingRouter);

export { router as apiRouter };
