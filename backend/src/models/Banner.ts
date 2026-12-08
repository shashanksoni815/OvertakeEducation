import { Schema, model, Document } from 'mongoose';

export interface IBanner extends Document {
  text: string;
  linkUrl?: string;
  linkLabel?: string;
  style: 'info' | 'warning' | 'success' | 'accent';
  startsAt?: Date;
  endsAt?: Date;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const bannerSchema = new Schema<IBanner>(
  {
    text: { type: String, required: true, trim: true },
    linkUrl: { type: String },
    linkLabel: { type: String },
    style: {
      type: String,
      enum: ['info', 'warning', 'success', 'accent'],
      default: 'accent',
    },
    startsAt: { type: Date },
    endsAt: { type: Date },
    enabled: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Banner = model<IBanner>('Banner', bannerSchema);
