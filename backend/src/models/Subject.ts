import { Schema, model, Document, Types } from 'mongoose';

export interface ISubject extends Document {
  name: string;
  slug: string;
  color: string;
  description: string;
  classLevelId: Types.ObjectId;
  classSlug: string;
  order: number;
  status: 'draft' | 'scheduled' | 'published';
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const subjectSchema = new Schema<ISubject>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    color: { type: String, required: true },
    description: { type: String, default: '' },
    classLevelId: { type: Schema.Types.ObjectId, ref: 'ClassLevel', required: true, index: true },
    classSlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    order: { type: Number, default: 0 },
    status: { type: String, enum: ['draft', 'scheduled', 'published'], default: 'published', index: true },
    publishedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

subjectSchema.index({ classSlug: 1, slug: 1 }, { unique: true });

export const Subject = model<ISubject>('Subject', subjectSchema);
