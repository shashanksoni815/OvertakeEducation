import { Schema, model, Document, Types } from 'mongoose';

export interface IExercise extends Document {
  title: string;
  slug: string;
  exerciseNumber: string;
  chapterId: Types.ObjectId;
  classSlug: string;
  subjectSlug: string;
  chapterSlug: string;
  order: number;
  isSample: boolean;
  status: 'draft' | 'scheduled' | 'published';
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const exerciseSchema = new Schema<IExercise>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    exerciseNumber: { type: String, required: true, trim: true },
    chapterId: { type: Schema.Types.ObjectId, ref: 'Chapter', required: true, index: true },
    classSlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    subjectSlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    chapterSlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    order: { type: Number, default: 0 },
    isSample: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['draft', 'scheduled', 'published'], default: 'published', index: true },
    publishedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

exerciseSchema.index({ classSlug: 1, subjectSlug: 1, chapterSlug: 1, slug: 1 }, { unique: true });
exerciseSchema.index({ title: 'text', exerciseNumber: 'text' }, { weights: { title: 8, exerciseNumber: 5 } });

export const Exercise = model<IExercise>('Exercise', exerciseSchema);
