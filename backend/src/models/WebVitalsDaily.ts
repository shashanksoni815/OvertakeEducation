import { Schema, model, Document } from 'mongoose';

export interface IWebVitalsDaily extends Document {
  pageType: 'home' | 'class' | 'subject' | 'chapter' | 'exercise' | 'dashboard' | 'other';
  metric: 'LCP' | 'INP' | 'CLS';
  dateKey: string;
  count: number;
  sum: number;
  goodCount: number;
  needsImprovementCount: number;
  poorCount: number;
}

const webVitalsDailySchema = new Schema<IWebVitalsDaily>(
  {
    pageType: {
      type: String,
      enum: ['home', 'class', 'subject', 'chapter', 'exercise', 'dashboard', 'other'],
      required: true,
    },
    metric: {
      type: String,
      enum: ['LCP', 'INP', 'CLS'],
      required: true,
    },
    dateKey: { type: String, required: true, trim: true, index: true },
    count: { type: Number, default: 0, min: 0 },
    sum: { type: Number, default: 0, min: 0 },
    goodCount: { type: Number, default: 0, min: 0 },
    needsImprovementCount: { type: Number, default: 0, min: 0 },
    poorCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: false }
);

webVitalsDailySchema.index({ pageType: 1, metric: 1, dateKey: 1 }, { unique: true });

export const WebVitalsDaily = model<IWebVitalsDaily>('WebVitalsDaily', webVitalsDailySchema);
