import { Schema, model, Document } from 'mongoose';

export interface IBoard extends Document {
  name: string;
  slug: string;
  shortName: string;
  tagline: string;
  version: number;
  noindex: boolean;
  canonicalOverride?: string;
  featured: boolean;
  deletedAt: Date | null;
  status: 'draft' | 'in_review' | 'scheduled' | 'published' | 'archived';
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const boardSchema = new Schema<IBoard>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    shortName: { type: String, required: true },
    tagline: { type: String, default: '' },
    version: { type: Number, default: 1 },
    noindex: { type: Boolean, default: false },
    canonicalOverride: { type: String },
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

export const Board = model<IBoard>('Board', boardSchema);
