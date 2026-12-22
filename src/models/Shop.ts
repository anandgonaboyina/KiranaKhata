import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { Language, SubscriptionStatus } from '@/types';

export interface IPaymentHistoryItem {
  paidAt: Date;
  amount: number;
  daysAdded: number;
  notedBy: string;
}

export interface IPushSubscriptionSubdoc {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  createdAt: Date;
}

export interface IShop extends Document {
  email: string;
  phone?: string;
  passwordHash: string;
  shopName: string;
  photoUrl?: string | null;
  photoPublicId?: string | null;
  qrCodeUrl?: string | null;
  qrCodePublicId?: string | null;
  preferredLanguage: Language;
  emailVerified: boolean;
  phoneVerified: boolean;
  sessionVersion: number;
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiresAt: Date;
  lastPaidAt: Date | null;
  lastPaidAmount: number | null;
  paymentHistory: IPaymentHistoryItem[];
  pushSubscriptions: IPushSubscriptionSubdoc[];
  lastExpiryPushAt?: Date | null;
  otpHash?: string;
  otpExpiresAt?: Date | null;
  otpAttempts: number;
  otpLastSentAt?: Date | null;
  otpPurpose?: 'verify_email' | 'reset_password' | null;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentHistorySchema = new Schema<IPaymentHistoryItem>(
  {
    paidAt: { type: Date, required: true, default: Date.now },
    amount: { type: Number, required: true, min: 0 },
    daysAdded: { type: Number, required: true, min: 1 },
    notedBy: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const PushSubscriptionSchema = new Schema<IPushSubscriptionSubdoc>(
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

const ShopSchema = new Schema<IShop>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    shopName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    photoUrl: {
      type: String,
      default: null,
    },
    photoPublicId: {
      type: String,
      default: null,
    },
    qrCodeUrl: {
      type: String,
      default: null,
    },
    qrCodePublicId: {
      type: String,
      default: null,
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'te', 'hi', 'ta', 'kn', 'mr', 'bn', 'gu'],
      default: 'en',
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    phoneVerified: {
      type: Boolean,
      default: false,
    },
    sessionVersion: {
      type: Number,
      default: 1,
    },
    subscriptionStatus: {
      type: String,
      enum: ['trial', 'active', 'expired'],
      default: 'trial',
    },
    subscriptionExpiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    lastPaidAt: {
      type: Date,
      default: null,
    },
    lastPaidAmount: {
      type: Number,
      default: null,
    },
    paymentHistory: {
      type: [PaymentHistorySchema],
      default: [],
    },
    pushSubscriptions: {
      type: [PushSubscriptionSchema],
      default: [],
    },
    lastExpiryPushAt: {
      type: Date,
      default: null,
    },
    otpHash: {
      type: String,
      select: false,
    },
    otpExpiresAt: {
      type: Date,
      default: null,
    },
    otpAttempts: {
      type: Number,
      default: 0,
    },
    otpLastSentAt: {
      type: Date,
      default: null,
    },
    otpPurpose: {
      type: String,
      enum: ['verify_email', 'reset_password', null],
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'shops',
  }
);

export const Shop: Model<IShop> =
  mongoose.models.Shop || mongoose.model<IShop>('Shop', ShopSchema);
