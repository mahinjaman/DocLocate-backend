import type { Request, Response } from 'express';
import { User, hashPassword } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/apiResponse';
import type {
  CreateUserInput,
  UpdateProfileInput,
  UpdateUserInput,
} from '../validators/user.validators';

export const userController = {
  // GET /users  (admin)
  async list(_req: Request, res: Response): Promise<void> {
    const users = await User.find().sort({ createdAt: -1 });
    sendSuccess(res, users);
  },

  // POST /users  (admin) — email is assigned here
  async create(req: Request, res: Response): Promise<void> {
    const input = req.body as CreateUserInput;
    const email = input.email.toLowerCase().trim();

    const exists = await User.exists({ email });
    if (exists) {
      throw ApiError.conflict('A user with this email already exists');
    }

    const user = await User.create({
      email,
      name: input.name,
      role: input.role,
      passwordHash: await hashPassword(input.password),
    });

    sendSuccess(res, user, 201);
  },

  // PATCH /users/:id  (admin) — email is NOT editable
  async update(req: Request, res: Response): Promise<void> {
    const input = req.body as UpdateUserInput;

    const user = await User.findById(req.params.id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    if (input.name !== undefined) {
      user.name = input.name;
    }
    if (input.role !== undefined) {
      user.role = input.role;
    }
    if (input.password) {
      user.passwordHash = await hashPassword(input.password);
    }

    await user.save();
    sendSuccess(res, user);
  },

  // DELETE /users/:id  (admin) — cannot delete your own account
  async remove(req: Request, res: Response): Promise<void> {
    if (req.user?.sub === req.params.id) {
      throw ApiError.badRequest('You cannot delete your own account');
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    sendSuccess(res, { id: req.params.id, deleted: true });
  },

  // PATCH /auth/profile  (any authenticated user) — own name/password only
  async updateProfile(req: Request, res: Response): Promise<void> {
    const input = req.body as UpdateProfileInput;

    const user = await User.findById(req.user?.sub);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    if (input.name !== undefined) {
      user.name = input.name;
    }
    if (input.password) {
      user.passwordHash = await hashPassword(input.password);
    }

    await user.save();
    sendSuccess(res, user);
  },
};
