import type { Request, Response } from 'express';
import { Clinic } from '../models/Clinic';
import { Review, recomputeClinicRating } from '../models/Review';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/apiResponse';
import type {
  CreateReviewInput,
  ListReviewsQuery,
} from '../validators/review.validators';

export const reviewController = {
  // GET /clinics/:id/reviews  (public) — paginated + rating distribution
  async list(req: Request, res: Response): Promise<void> {
    const clinicId = req.params.id;
    const query = req.query as unknown as ListReviewsQuery;
    const skip = (query.page - 1) * query.limit;

    const [items, total, distribution] = await Promise.all([
      Review.find({ clinic: clinicId }).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
      Review.countDocuments({ clinic: clinicId }),
      Review.aggregate<{ _id: number; count: number }>([
        { $match: { clinic: (await Clinic.exists({ _id: clinicId }))?._id } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
    ]);

    // Normalize the distribution into a 5→1 star map.
    const stars: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const bucket of distribution) {
      stars[bucket._id] = bucket.count;
    }

    sendSuccess(res, { items, distribution: stars }, 200, {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    });
  },

  // POST /clinics/:id/reviews  (public) — leave a review
  async create(req: Request, res: Response): Promise<void> {
    const clinicId = req.params.id;
    const exists = await Clinic.exists({ _id: clinicId, isActive: true });
    if (!exists) {
      throw ApiError.notFound('Clinic not found');
    }

    const input = req.body as CreateReviewInput;
    const review = await Review.create({
      clinic: clinicId,
      author: input.author,
      rating: input.rating,
      comment: input.comment,
    });

    // Keep the clinic's aggregate rating in sync.
    await recomputeClinicRating(clinicId);

    sendSuccess(res, review, 201);
  },
};
