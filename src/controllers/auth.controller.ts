import type { Request, Response } from 'express';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/apiResponse';
import { signAuthToken } from '../middleware/auth';
import type { LoginInput } from '../validators/auth.validators';

export const authController = {
  // POST /auth/login
  async login(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body as LoginInput;

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const isValid = await user.comparePassword(password);
    if (!isValid) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const token = signAuthToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    sendSuccess(res, {
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  },

  // GET /auth/me  (protected)
  async me(req: Request, res: Response): Promise<void> {
    sendSuccess(res, req.user);
  },
};
