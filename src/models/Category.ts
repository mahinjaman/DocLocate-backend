import { Schema, model, type HydratedDocument, type Model } from 'mongoose';
import type { LocalizedString } from '../types/common';
import { normalizeDocument } from '../utils/toJSON';

/**
 * A clinic category (e.g. Dental, Dermatology) with bilingual labels.
 * `slug` is the stable, URL-safe identifier referenced by clinics.
 */
export interface ICategory {
  slug: string;
  name: LocalizedString;
  icon?: string;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type CategoryDocument = HydratedDocument<ICategory>;

const LocalizedStringSchema = new Schema<LocalizedString>(
  {
    en: { type: String, required: true, trim: true },
    ar: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const CategorySchema = new Schema<ICategory>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    name: { type: LocalizedStringSchema, required: true },
    icon: { type: String, trim: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: normalizeDocument,
    },
  },
);

export const Category: Model<ICategory> = model<ICategory>('Category', CategorySchema);
