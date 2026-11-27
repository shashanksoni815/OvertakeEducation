import { Schema, model, Document, Types } from 'mongoose';

export interface IChapterFAQ {
  question: string;
  answer: string;
}

export interface IChapter extends Document {
  title: string;
  slug: string;
  chapterNumber: number;
  subjectId: Types.ObjectId;
  classLevelId: Types.ObjectId;
  classSlug: string;
  subjectSlug: string;
  summary: string;
  keyPoints: string[];
  faqs: IChapterFAQ[];
  badge?: string;
  order: number;
  isSample: boolean;
  featured: boolean;
  status: 'draft' | 'scheduled' | 'published';
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const chapterSchema = new Schema<IChapter>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    chapterNumber: { type: Number, required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    classLevelId: { type: Schema.Types.ObjectId, ref: 'ClassLevel', required: true, index: true },
    classSlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    subjectSlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    summary: { type: String, default: '' },
    keyPoints: [{ type: String }],
    faqs: [
      {
        question: { type: String, required: true },
        answer: { type: String, required: true },
      },
    ],
    badge: { type: String },
    order: { type: Number, default: 0 },
    isSample: { type: Boolean, default: false, index: true },
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['draft', 'scheduled', 'published'], default: 'published', index: true },
    publishedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

chapterSchema.index({ classSlug: 1, subjectSlug: 1, slug: 1 }, { unique: true });
chapterSchema.index({ title: 'text', summary: 'text' }, { weights: { title: 10, summary: 5 } });

export const Chapter = model<IChapter>('Chapter', chapterSchema);
