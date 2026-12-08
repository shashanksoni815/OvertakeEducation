import { Schema, model, Document } from 'mongoose';

export interface IClassLevel extends Document {
  level: number;
  slug: string;
  label: string;
  isBoardPriority: boolean;
  streamNote: string;
  order: number;
  version: number;
  noindex: boolean;
  canonicalOverride?: string;
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
  featured: boolean;
  deletedAt: Date | null;
  status: 'draft' | 'in_review' | 'scheduled' | 'published' | 'archived';
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const classLevelSchema = new Schema<IClassLevel>(
  {
    level: { type: Number, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    label: { type: String, required: true },
    isBoardPriority: { type: Boolean, default: false },
    streamNote: { type: String, default: '' },
    order: { type: Number, default: 0 },
    version: { type: Number, default: 1 },
    noindex: { type: Boolean, default: false },
    canonicalOverride: { type: String },
    seoTitle: { type: String },
    seoDescription: { type: String },
    ogImage: { type: String },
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

export const ClassLevel = model<IClassLevel>('ClassLevel', classLevelSchema);
