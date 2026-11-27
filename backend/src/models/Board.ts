import { Schema, model, Document } from 'mongoose';

export interface IBoard extends Document {
  name: string;
  slug: string;
  shortName: string;
  tagline: string;
  status: 'draft' | 'scheduled' | 'published';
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
    status: { type: String, enum: ['draft', 'scheduled', 'published'], default: 'published', index: true },
    publishedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const Board = model<IBoard>('Board', boardSchema);
