import { Clinic, type ClinicDocument } from '../models/Clinic';
import { ApiError } from '../utils/ApiError';
import type { PaginationMeta } from '../utils/apiResponse';
import type {
  CreateClinicInput,
  ListClinicsQuery,
  UpdateClinicInput,
} from '../validators/clinic.validators';
import { Category } from '../models/Category';

interface PaginatedClinics {
  items: ClinicDocument[];
  meta: PaginationMeta;
}

/**
 * Encapsulates all clinic persistence logic so controllers stay thin
 * and the same operations can be reused (e.g. by a seeder or a CLI).
 */
export const clinicService = {
  async list(query: ListClinicsQuery): Promise<PaginatedClinics> {
    const filter: Record<string, unknown> = { isActive: true };

    if (query.promoted !== undefined) {
      filter.isPromoted = query.promoted;
    }

    if (query.category) {
      const category = await Category.findOne({ slug: query.category }).select('_id').lean();
      // Unknown category slug yields an impossible filter -> empty page.
      filter.category = category?._id ?? null;
    }

    if (query.search) {
      filter.$text = { $search: query.search };
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      Clinic.find(filter)
        .populate('category', 'slug name icon')
        .sort({ isPromoted: -1, createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Clinic.countDocuments(filter),
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async listPromoted(limit = 8): Promise<ClinicDocument[]> {
    return Clinic.find({ isActive: true, isPromoted: true })
      .populate('category', 'slug name icon')
      .sort({ createdAt: -1 })
      .limit(limit);
  },

  async getById(id: string): Promise<ClinicDocument> {
    const clinic = await Clinic.findById(id).populate('category', 'slug name icon');
    if (!clinic) {
      throw ApiError.notFound('Clinic not found');
    }
    return clinic;
  },

  async create(input: CreateClinicInput): Promise<ClinicDocument> {
    await this.assertCategoryExists(input.category);
    const clinic = await Clinic.create(input);
    return clinic.populate('category', 'slug name icon');
  },

  async update(id: string, input: UpdateClinicInput): Promise<ClinicDocument> {
    if (input.category) {
      await this.assertCategoryExists(input.category);
    }
    const clinic = await Clinic.findByIdAndUpdate(id, input, {
      new: true,
      runValidators: true,
    }).populate('category', 'slug name icon');

    if (!clinic) {
      throw ApiError.notFound('Clinic not found');
    }
    return clinic;
  },

  async remove(id: string): Promise<void> {
    const result = await Clinic.findByIdAndDelete(id);
    if (!result) {
      throw ApiError.notFound('Clinic not found');
    }
  },

  async assertCategoryExists(categoryId: string): Promise<void> {
    const exists = await Category.exists({ _id: categoryId });
    if (!exists) {
      throw ApiError.badRequest('Referenced category does not exist');
    }
  },
};
