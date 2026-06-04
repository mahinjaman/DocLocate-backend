import type { Request, Response } from 'express';
import { Category } from '../models/Category';
import { Clinic } from '../models/Clinic';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/apiResponse';
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from '../validators/category.validators';

export const categoryController = {
  // GET /categories  (public — active only)
  async list(_req: Request, res: Response): Promise<void> {
    const categories = await Category.find({ isActive: true }).sort({ order: 1, 'name.en': 1 });
    sendSuccess(res, categories);
  },

  // GET /categories/all  (admin — includes inactive)
  async listAll(_req: Request, res: Response): Promise<void> {
    const categories = await Category.find().sort({ order: 1, 'name.en': 1 });
    sendSuccess(res, categories);
  },

  // POST /categories  (admin)
  async create(req: Request, res: Response): Promise<void> {
    const input = req.body as CreateCategoryInput;
    const exists = await Category.exists({ slug: input.slug });
    if (exists) {
      throw ApiError.conflict('A category with this slug already exists');
    }
    const category = await Category.create(input);
    sendSuccess(res, category, 201);
  },

  // PATCH /categories/:id  (admin)
  async update(req: Request, res: Response): Promise<void> {
    const input = req.body as UpdateCategoryInput;
    if (input.slug) {
      const clash = await Category.findOne({ slug: input.slug, _id: { $ne: req.params.id } })
        .select('_id')
        .lean();
      if (clash) {
        throw ApiError.conflict('A category with this slug already exists');
      }
    }
    const category = await Category.findByIdAndUpdate(req.params.id, input, {
      new: true,
      runValidators: true,
    });
    if (!category) {
      throw ApiError.notFound('Category not found');
    }
    sendSuccess(res, category);
  },

  // DELETE /categories/:id  (admin) — blocked while clinics reference it
  async remove(req: Request, res: Response): Promise<void> {
    const inUse = await Clinic.exists({ category: req.params.id });
    if (inUse) {
      throw ApiError.conflict('Cannot delete a category that still has clinics assigned');
    }
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      throw ApiError.notFound('Category not found');
    }
    sendSuccess(res, { id: req.params.id, deleted: true });
  },
};
