import { Schema, model, Types, type HydratedDocument, type Model } from 'mongoose';
import { normalizeDocument } from '../utils/toJSON';

/**
 * A customer review attached to a clinic. The clinic's aggregate
 * `rating` / `reviewsCount` are recomputed from these documents.
 */
export interface IReview {
  clinic: Types.ObjectId;
  author: string;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

export type ReviewDocument = HydratedDocument<IReview>;

const ReviewSchema = new Schema<IReview>(
  {
    clinic: { type: Schema.Types.ObjectId, ref: 'Clinic', required: true, index: true },
    author: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false, transform: normalizeDocument },
  },
);

ReviewSchema.index({ clinic: 1, createdAt: -1 });

export const Review: Model<IReview> = model<IReview>('Review', ReviewSchema);

/**
 * Recomputes and persists a clinic's average rating and review count
 * from its review documents. Call after any review mutation.
 */
export async function recomputeClinicRating(clinicId: Types.ObjectId | string): Promise<void> {
  const { Clinic } = await import('./Clinic');
  const stats = await Review.aggregate<{ avg: number; count: number }>([
    { $match: { clinic: new Types.ObjectId(clinicId) } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const avg = stats[0]?.avg ?? 0;
  const count = stats[0]?.count ?? 0;

  await Clinic.findByIdAndUpdate(clinicId, {
    rating: Math.round(avg * 10) / 10,
    reviewsCount: count,
  });
}
