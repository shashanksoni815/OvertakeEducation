import { Schema, model, Document } from 'mongoose';

export interface IPageViewDaily extends Document {
  path: string;
  contentType: 'class' | 'subject' | 'chapter' | 'exercise' | 'other';
  classSlug?: string;
  subjectSlug?: string;
  contentId?: string;
  dateKey: string; // IST YYYY-MM-DD
  count: number;
}

const pageViewDailySchema = new Schema<IPageViewDaily>(
  {
    path: { type: String, required: true, trim: true, maxlength: 240 },
    contentType: {
      type: String,
      enum: ['class', 'subject', 'chapter', 'exercise', 'other'],
      required: true,
      index: true,
    },
    classSlug: { type: String, trim: true },
    subjectSlug: { type: String, trim: true },
    contentId: { type: String, trim: true },
    dateKey: { type: String, required: true, trim: true, index: true },
    count: { type: Number, default: 0, min: 0 },
  },
  { timestamps: false }
);

pageViewDailySchema.index({ path: 1, dateKey: 1 }, { unique: true });
pageViewDailySchema.index({ dateKey: -1, count: -1 });

export const PageViewDaily = model<IPageViewDaily>('PageViewDaily', pageViewDailySchema);
