import { Schema, model, Document } from 'mongoose';

export interface IClassLevel extends Document {
  level: number;
  slug: string;
  label: string;
  isBoardPriority: boolean;
  streamNote: string;
  order: number;
  status: 'draft' | 'scheduled' | 'published';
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
    status: { type: String, enum: ['draft', 'scheduled', 'published'], default: 'published', index: true },
    publishedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const ClassLevel = model<IClassLevel>('ClassLevel', classLevelSchema);
