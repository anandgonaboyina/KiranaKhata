import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import type { CustomerStatus } from '@/types';

export interface ICustomer extends Document {
  shopId: Types.ObjectId;
  name: string;
  phone: string;
  photoUrl?: string | null;
  photoPublicId?: string | null;
  totalPending: number;
  lastUpdatedAt: Date;
  status: CustomerStatus;
  deleteAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    photoUrl: {
      type: String,
      default: null,
    },
    photoPublicId: {
      type: String,
      default: null,
    },
    totalPending: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['active', 'paid'],
      default: 'active',
    },
    deleteAt: {
      type: Date,
      default: undefined,
    },
  },
  {
    timestamps: true,
    collection: 'customers',
  }
);

CustomerSchema.index({ shopId: 1, phone: 1 }, { unique: true });
CustomerSchema.index({ deleteAt: 1 }, { expireAfterSeconds: 0, sparse: true });

export const Customer: Model<ICustomer> =
  mongoose.models.Customer ||
  mongoose.model<ICustomer>('Customer', CustomerSchema);
