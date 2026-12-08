import { Schema, model, Document, Types } from 'mongoose';

export interface IRecentView extends Document {
  userId: Types.ObjectId;
  targetType: 'chapter' | 'exercise';
  classSlug: string;
  subjectSlug: string;
  chapterSlug: string;
  exerciseSlug?: string;
  title: string;
  viewedAt: Date;
}

const recentViewSchema = new Schema<IRecentView>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: { type: String, enum: ['chapter', 'exercise'], required: true },
    classSlug: { type: String, required: true, lowercase: true, trim: true },
    subjectSlug: { type: String, required: true, lowercase: true, trim: true },
    chapterSlug: { type: String, required: true, lowercase: true, trim: true },
    exerciseSlug: { type: String, default: '' },
    title: { type: String, required: true, trim: true },
    viewedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

recentViewSchema.index(
  { userId: 1, classSlug: 1, subjectSlug: 1, chapterSlug: 1, exerciseSlug: 1 },
  { unique: true }
);
// Automatically expire old views after 90 days
recentViewSchema.index({ viewedAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const RecentView = model<IRecentView>('RecentView', recentViewSchema);
