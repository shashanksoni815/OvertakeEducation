import { Schema, model, Document } from 'mongoose';

export interface ISubscriber extends Document {
  email: string;
  consentAt: Date;
  source: string;
  status: 'pending' | 'active' | 'subscribed' | 'unsubscribed';
  confirmTokenHash?: string;
  confirmExpiresAt?: Date;
  unsubscribeToken?: string;
  createdAt: Date;
  updatedAt: Date;
}

const subscriberSchema = new Schema<ISubscriber>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    consentAt: { type: Date, default: Date.now },
    source: { type: String, default: 'footer' },
    status: {
      type: String,
      enum: ['pending', 'active', 'subscribed', 'unsubscribed'],
      default: 'pending',
      index: true,
    },
    confirmTokenHash: { type: String, index: true },
    confirmExpiresAt: { type: Date },
    unsubscribeToken: { type: String, index: true },
  },
  { timestamps: true }
);

export const Subscriber = model<ISubscriber>('Subscriber', subscriberSchema);
