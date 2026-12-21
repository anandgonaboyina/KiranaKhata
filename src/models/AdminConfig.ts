import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IAdminConfig extends Document {
  adminPhone: string;
  upiId: string;
  upiName: string;
  monthlyFee: number;
  updatedAt: Date;
  createdAt: Date;
}

const AdminConfigSchema = new Schema<IAdminConfig>(
  {
    adminPhone: {
      type: String,
      required: true,
      trim: true,
    },
    upiId: {
      type: String,
      default: '',
      trim: true,
    },
    upiName: {
      type: String,
      default: 'KiranaKhata',
      trim: true,
    },
    monthlyFee: {
      type: Number,
      default: 35,
      min: 1,
    },
  },
  {
    timestamps: true,
    collection: 'admin_configs',
  }
);

export const AdminConfig: Model<IAdminConfig> =
  mongoose.models.AdminConfig ||
  mongoose.model<IAdminConfig>('AdminConfig', AdminConfigSchema);
