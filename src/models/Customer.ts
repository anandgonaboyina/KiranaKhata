import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import type { CustomerStatus } from '@/types';

export interface ISettlementHistoryItem {
  amount: number;
  settledAt: Date;
}

export interface ICustomerPushSub {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  createdAt: Date;
}

export interface ICustomer extends Document {
  shopId: Types.ObjectId;
  name: string;
  phone: string;
  photoUrl?: string | null;
  photoPublicId?: string | null;
  totalPending: number;
  lastUpdatedAt: Date;
  status: CustomerStatus;
  lastSettledAt: Date | null;
  settlementHistory: ISettlementHistoryItem[];
  pushSubscriptions: ICustomerPushSub[];
  pendingNotifyCount: number;
  lastItemNotifyAt: Date | null;
  lastReminderSentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const SettlementHistorySchema = new Schema<ISettlementHistoryItem>(
  {
    amount: { type: Number, required: true, min: 0 },
    settledAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false }
);

const CustomerPushSubSchema = new Schema<ICustomerPushSub>(
  {
    endpoint: { type: String, required: true, trim: true },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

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
    lastSettledAt: {
      type: Date,
      default: null,
    },
    settlementHistory: {
      type: [SettlementHistorySchema],
      default: [],
    },
    pushSubscriptions: {
      type: [CustomerPushSubSchema],
      default: [],
    },
    pendingNotifyCount: {
      type: Number,
      default: 0,
    },
    lastItemNotifyAt: {
      type: Date,
      default: null,
    },
    lastReminderSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'customers',
  }
);

// NOTE: Customer documents are NEVER TTL-deleted so settlementHistory (last 5 proofs) stays permanently.
// Individual settled Transaction line items carry the 30-day sparse TTL index instead.
CustomerSchema.index({ shopId: 1, phone: 1 }, { unique: true });

export const Customer: Model<ICustomer> =
  mongoose.models.Customer ||
  mongoose.model<ICustomer>('Customer', CustomerSchema);
