import { Schema, model, Document, Types } from 'mongoose';

export interface IExercise extends Document {
  title: string;
  slug: string;
  exerciseNumber: string;
  chapterId: Types.ObjectId;
  classSlug: string;
  subjectSlug: string;
  chapterSlug: string;
  lectureVideo?: {
    youtubeId: string;
    title: string;
  };
  order: number;
  isSample: boolean;
  version: number;
  noindex: boolean;
  canonicalOverride?: string;
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
  description?: string;
  contentUpdatedAt?: Date;
  featured: boolean;
  deletedAt: Date | null;
  status: 'draft' | 'in_review' | 'scheduled' | 'published' | 'archived';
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
    lectureVideo: {
      youtubeId: { type: String },
      title: { type: String },
    },
    order: { type: Number, default: 0 },
    isSample: { type: Boolean, default: false, index: true },
    version: { type: Number, default: 1 },
    noindex: { type: Boolean, default: false },
    canonicalOverride: { type: String },
    seoTitle: { type: String },
    seoDescription: { type: String },
    ogImage: { type: String },
    description: { type: String },
    contentUpdatedAt: { type: Date, default: Date.now },
    featured: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null, index: true },
    status: {
      type: String,
      enum: ['draft', 'in_review', 'scheduled', 'published', 'archived'],
      default: 'published',
      index: true,
    },
    publishedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

exerciseSchema.index({ classSlug: 1, subjectSlug: 1, chapterSlug: 1, slug: 1 }, { unique: true });
exerciseSchema.index({ status: 1, deletedAt: 1, publishedAt: 1, classSlug: 1, subjectSlug: 1, chapterSlug: 1 });
exerciseSchema.index({ title: 'text', exerciseNumber: 'text' }, { weights: { title: 8, exerciseNumber: 5 } });

export const Exercise = model<IExercise>('Exercise', exerciseSchema);
