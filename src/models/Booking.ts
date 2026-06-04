import { Schema, model, Types, type HydratedDocument, type Model } from 'mongoose';
import type { LocalizedString } from '../types/common';
import { normalizeDocument } from '../utils/toJSON';

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export const BOOKING_STATUSES: readonly BookingStatus[] = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
];

/**
 * A snapshot of a booked service. Stored on the booking so historical
 * records stay accurate even if the clinic later edits its price list.
 */
export interface IBookingItem {
  name: LocalizedString;
  price: number;
  durationMinutes: number;
}

/**
 * The person who made the booking.
 */
export interface IBookingCustomer {
  name: string;
  phone: string;
  email?: string;
}

export interface IBooking {
  clinic: Types.ObjectId;
  items: IBookingItem[];
  customer: IBookingCustomer;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm (24h)
  notes?: string;
  totalPrice: number;
  totalDuration: number;
  currency: string;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type BookingDocument = HydratedDocument<IBooking>;

const BookingItemSchema = new Schema<IBookingItem>(
  {
    name: {
      type: new Schema<LocalizedString>(
        { en: { type: String, required: true }, ar: { type: String, required: true } },
        { _id: false },
      ),
      required: true,
    },
    price: { type: Number, required: true, min: 0 },
    durationMinutes: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const BookingCustomerSchema = new Schema<IBookingCustomer>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
  },
  { _id: false },
);

const BookingSchema = new Schema<IBooking>(
  {
    clinic: { type: Schema.Types.ObjectId, ref: 'Clinic', required: true, index: true },
    items: { type: [BookingItemSchema], required: true },
    customer: { type: BookingCustomerSchema, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    notes: { type: String, trim: true },
    totalPrice: { type: Number, required: true, min: 0 },
    totalDuration: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'SAR', trim: true },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false, transform: normalizeDocument },
  },
);

// Most recent bookings first for the dashboard list.
BookingSchema.index({ createdAt: -1 });

export const Booking: Model<IBooking> = model<IBooking>('Booking', BookingSchema);
