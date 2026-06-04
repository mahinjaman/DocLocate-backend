import { Schema, model, Types, type HydratedDocument, type Model } from 'mongoose';
import type { LocalizedString } from '../types/common';
import { normalizeDocument } from '../utils/toJSON';

/**
 * A clinic image with an optional bilingual alt text for accessibility.
 */
export interface IClinicImage {
  url: string;
  alt?: LocalizedString;
}

/**
 * Outbound contact / booking links for a clinic.
 */
export interface IClinicLinks {
  website?: string;
  whatsapp?: string;
  phone?: string;
  mapUrl?: string;
}

/**
 * A bookable service offered by a clinic (Fresha-style price list item):
 * a bilingual name, a price, and a duration in minutes.
 */
export interface IClinicService {
  name: LocalizedString;
  price: number;
  durationMinutes: number;
  /** Optional grouping label (e.g. "Featured", "Packages") for service tabs. */
  category?: LocalizedString;
}

/**
 * Opening hours for a single weekday. `closed` venues omit the times.
 * `day` is the lowercase English weekday key (monday … sunday).
 */
export interface IOpeningHours {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  open: string;
  close: string;
  closed: boolean;
}

/**
 * A staff/team member shown on the clinic profile and their own detail page.
 */
export interface ITeamMember {
  name: string;
  title: LocalizedString;
  avatar?: string;
  rating: number;
  bio?: LocalizedString;
  experienceYears: number;
  specialties: string[];
}

/**
 * Geographic coordinates used to render an embedded map.
 */
export interface ICoordinates {
  lat: number;
  lng: number;
}

/**
 * Core clinic entity. All human-readable content is bilingual.
 */
export interface IClinic {
  name: LocalizedString;
  description: LocalizedString;
  category: Types.ObjectId;
  city: LocalizedString;
  address: LocalizedString;
  coverImage: string;
  gallery: IClinicImage[];
  services: IClinicService[];
  team: ITeamMember[];
  links: IClinicLinks;
  openingHours: IOpeningHours[];
  coordinates?: ICoordinates;
  rating: number;
  reviewsCount: number;
  currency: string;
  isPromoted: boolean;
  isActive: boolean;
  promotionLabel?: LocalizedString;
  createdAt: Date;
  updatedAt: Date;
}

export type ClinicDocument = HydratedDocument<IClinic>;

const LocalizedStringSchema = new Schema<LocalizedString>(
  {
    en: { type: String, required: true, trim: true },
    ar: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const OptionalLocalizedStringSchema = new Schema<LocalizedString>(
  {
    en: { type: String, trim: true, default: '' },
    ar: { type: String, trim: true, default: '' },
  },
  { _id: false },
);

const ClinicImageSchema = new Schema<IClinicImage>(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: OptionalLocalizedStringSchema, required: false },
  },
  { _id: false },
);

const ClinicLinksSchema = new Schema<IClinicLinks>(
  {
    website: { type: String, trim: true },
    whatsapp: { type: String, trim: true },
    phone: { type: String, trim: true },
    mapUrl: { type: String, trim: true },
  },
  { _id: false },
);

const ClinicServiceSchema = new Schema<IClinicService>(
  {
    name: { type: LocalizedStringSchema, required: true },
    price: { type: Number, required: true, min: 0 },
    durationMinutes: { type: Number, required: true, min: 0 },
    category: { type: OptionalLocalizedStringSchema, required: false },
  },
  { _id: false },
);

const OpeningHoursSchema = new Schema<IOpeningHours>(
  {
    day: {
      type: String,
      required: true,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
    },
    open: { type: String, default: '09:00', trim: true },
    close: { type: String, default: '17:00', trim: true },
    closed: { type: Boolean, default: false },
  },
  { _id: false },
);

const TeamMemberSchema = new Schema<ITeamMember>(
  {
    name: { type: String, required: true, trim: true },
    title: { type: OptionalLocalizedStringSchema, required: false },
    avatar: { type: String, trim: true },
    rating: { type: Number, default: 5, min: 0, max: 5 },
    bio: { type: OptionalLocalizedStringSchema, required: false },
    experienceYears: { type: Number, default: 0, min: 0 },
    specialties: { type: [String], default: [] },
  },
  { _id: false },
);

const CoordinatesSchema = new Schema<ICoordinates>(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false },
);

const ClinicSchema = new Schema<IClinic>(
  {
    name: { type: LocalizedStringSchema, required: true },
    description: { type: LocalizedStringSchema, required: true },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    city: { type: LocalizedStringSchema, required: true },
    address: { type: LocalizedStringSchema, required: true },
    coverImage: { type: String, required: true, trim: true },
    gallery: { type: [ClinicImageSchema], default: [] },
    services: { type: [ClinicServiceSchema], default: [] },
    team: { type: [TeamMemberSchema], default: [] },
    links: { type: ClinicLinksSchema, default: {} },
    openingHours: { type: [OpeningHoursSchema], default: [] },
    coordinates: { type: CoordinatesSchema, required: false },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewsCount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'SAR', trim: true },
    isPromoted: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    promotionLabel: { type: OptionalLocalizedStringSchema, required: false },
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

// Full-text search across both languages of the clinic name.
ClinicSchema.index({ 'name.en': 'text', 'name.ar': 'text' });
// Common dashboard / portal listing sort.
ClinicSchema.index({ isPromoted: -1, createdAt: -1 });

export const Clinic: Model<IClinic> = model<IClinic>('Clinic', ClinicSchema);
