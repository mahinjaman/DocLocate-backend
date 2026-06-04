import type { Request, Response } from 'express';
import { Booking, type BookingStatus, type IBookingItem } from '../models/Booking';
import { Clinic } from '../models/Clinic';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/apiResponse';
import type {
  CreateBookingInput,
  ListBookingsQuery,
  UpdateBookingInput,
} from '../validators/booking.validators';

export const bookingController = {
  // POST /bookings  (public) — create an appointment request
  async create(req: Request, res: Response): Promise<void> {
    const input = req.body as CreateBookingInput;

    const clinic = await Clinic.findOne({ _id: input.clinic, isActive: true });
    if (!clinic) {
      throw ApiError.notFound('Clinic not found');
    }

    // Resolve & re-price the selected services server-side (never trust the client).
    const items: IBookingItem[] = [];
    for (const index of input.serviceIndexes) {
      const service = clinic.services[index];
      if (!service) {
        throw ApiError.badRequest(`Invalid service selection: ${index}`);
      }
      items.push({
        name: service.name,
        price: service.price,
        durationMinutes: service.durationMinutes,
      });
    }

    const totalPrice = items.reduce((sum, item) => sum + item.price, 0);
    const totalDuration = items.reduce((sum, item) => sum + item.durationMinutes, 0);

    const booking = await Booking.create({
      clinic: clinic._id,
      items,
      customer: {
        name: input.customer.name,
        phone: input.customer.phone,
        email: input.customer.email || undefined,
      },
      date: input.date,
      time: input.time,
      notes: input.notes,
      totalPrice,
      totalDuration,
      currency: clinic.currency,
      status: 'pending',
    });

    sendSuccess(res, booking, 201);
  },

  // GET /bookings  (admin) — filtered + paginated
  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as ListBookingsQuery;
    const filter: Record<string, unknown> = {};
    if (query.status) {
      filter.status = query.status;
    }
    if (query.clinic) {
      filter.clinic = query.clinic;
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      Booking.find(filter)
        .populate('clinic', 'name city coverImage')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Booking.countDocuments(filter),
    ]);

    sendSuccess(res, items, 200, {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    });
  },

  // PATCH /bookings/:id  (admin) — edit status, schedule, notes or customer
  async update(req: Request, res: Response): Promise<void> {
    const input = req.body as UpdateBookingInput;

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }

    if (input.status !== undefined) {
      booking.status = input.status as BookingStatus;
    }
    if (input.date !== undefined) {
      booking.date = input.date;
    }
    if (input.time !== undefined) {
      booking.time = input.time;
    }
    if (input.notes !== undefined) {
      booking.notes = input.notes;
    }
    if (input.customer) {
      if (input.customer.name !== undefined) {
        booking.customer.name = input.customer.name;
      }
      if (input.customer.phone !== undefined) {
        booking.customer.phone = input.customer.phone;
      }
      if (input.customer.email !== undefined) {
        booking.customer.email = input.customer.email || undefined;
      }
    }

    await booking.save();
    await booking.populate('clinic', 'name city coverImage');
    sendSuccess(res, booking);
  },
};
