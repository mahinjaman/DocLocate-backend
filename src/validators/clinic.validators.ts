import { z } from 'zod';

const localizedString = z.object({
  en: z.string().min(1, 'English value is required').trim(),
  ar: z.string().min(1, 'Arabic value is required').trim(),
});

const optionalLocalizedString = z.object({
  en: z.string().trim().default(''),
  ar: z.string().trim().default(''),
});

const clinicImage = z.object({
  url: z.string().url('Image URL must be valid'),
  alt: optionalLocalizedString.optional(),
});

const clinicLinks = z.object({
  website: z.string().url().optional().or(z.literal('')),
  whatsapp: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  mapUrl: z.string().url().optional().or(z.literal('')),
});

const clinicService = z.object({
  name: localizedString,
  price: z.number().min(0),
  durationMinutes: z.number().int().min(0),
  category: optionalLocalizedString.optional(),
});

const teamMember = z.object({
  name: z.string().min(1, 'Member name is required').trim(),
  title: optionalLocalizedString,
  avatar: z.string().url().optional().or(z.literal('')),
  rating: z.number().min(0).max(5).default(5),
  bio: optionalLocalizedString.optional(),
  experienceYears: z.number().int().min(0).default(0),
  specialties: z.array(z.string().trim()).default([]),
});

const coordinates = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

const openingHours = z.object({
  day: z.enum(WEEKDAYS),
  open: z.string().trim().default('09:00'),
  close: z.string().trim().default('17:00'),
  closed: z.boolean().default(false),
});

const objectId = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const createClinicSchema = z.object({
  name: localizedString,
  description: localizedString,
  category: objectId,
  city: localizedString,
  address: localizedString,
  coverImage: z.string().url('Cover image must be a valid URL'),
  gallery: z.array(clinicImage).default([]),
  services: z.array(clinicService).default([]),
  team: z.array(teamMember).default([]),
  links: clinicLinks.default({}),
  openingHours: z.array(openingHours).default([]),
  coordinates: coordinates.optional(),
  rating: z.number().min(0).max(5).default(0),
  reviewsCount: z.number().int().min(0).default(0),
  currency: z.string().trim().default('SAR'),
  isPromoted: z.boolean().default(false),
  isActive: z.boolean().default(true),
  promotionLabel: optionalLocalizedString.optional(),
});

export const updateClinicSchema = createClinicSchema.partial();

export const clinicIdParamSchema = z.object({
  id: objectId,
});

export const listClinicsQuerySchema = z.object({
  category: z.string().trim().optional(),
  search: z.string().trim().optional(),
  promoted: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

export type CreateClinicInput = z.infer<typeof createClinicSchema>;
export type UpdateClinicInput = z.infer<typeof updateClinicSchema>;
export type ListClinicsQuery = z.infer<typeof listClinicsQuerySchema>;
