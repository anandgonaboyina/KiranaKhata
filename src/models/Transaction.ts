import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import type { TransactionType } from '@/types';

export interface ITransaction extends Document {
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  clientTxId: string;
  type: TransactionType;
  itemName: string;
  quantity?: number;
  unitPrice?: number;
  amount: number;
  date: Date;
  weekday?: string | null;
  isPaid: boolean;
  paidAt: Date | null;
  settledByTxId: Types.ObjectId | null;
  settledItemId: Types.ObjectId | null;
  deleteAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    clientTxId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['item', 'payment'],
      required: true,
    },
    itemName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    quantity: {
      type: Number,
      default: 1,
      min: 0.01,
    },
    unitPrice: {
      type: Number,
      default: undefined,
      min: 0.01,
    },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (value: number) => typeof value === 'number' && Number.isFinite(value) && value > 0,
        message: 'Amount must be strictly greater than 0',
      },
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    weekday: {
      type: String,
      default: null,
      trim: true,
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    settledByTxId: {
      type: Schema.Types.ObjectId,
      ref: 'Transaction',
      default: null,
    },
    settledItemId: {
      type: Schema.Types.ObjectId,
      ref: 'Transaction',
      default: null,
    },
    deleteAt: {
      type: Date,
      default: undefined,
    },
  },
  {
    timestamps: true,
    collection: 'transactions',
  }
);

TransactionSchema.index({ customerId: 1, date: -1 });
TransactionSchema.index({ deleteAt: 1 }, { expireAfterSeconds: 0, sparse: true });

export const Transaction: Model<ITransaction> =
  mongoose.models.Transaction ||
  mongoose.model<ITransaction>('Transaction', TransactionSchema);
