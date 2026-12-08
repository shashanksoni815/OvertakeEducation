import { Schema, model, Document } from 'mongoose';

export interface ISubscriber extends Document {
  email: string;
  consentAt: Date;
  source: string;
  status: 'subscribed' | 'unsubscribed';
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
      enum: ['subscribed', 'unsubscribed'],
      default: 'subscribed',
      index: true,
    },
  },
  { timestamps: true }
);

export const Subscriber = model<ISubscriber>('Subscriber', subscriberSchema);
