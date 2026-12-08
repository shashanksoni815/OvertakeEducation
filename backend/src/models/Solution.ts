import { Schema, model, Document, Types } from 'mongoose';
import type { ContentBlock } from '../types/blocks';

export interface ISolution extends Document {
  exerciseId: Types.ObjectId;
  questionNumber: number;
  questionText: string;
  blocks: ContentBlock[];
  order: number;
  difficulty: 'easy' | 'medium' | 'hard';
  marks?: number;
  hints?: string[];
  formulasUsed?: string[];
  commonMistakes?: string[];
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
  contentUpdatedAt?: Date;
  isSample: boolean;
  version: number;
  noindex: boolean;
  canonicalOverride?: string;
  deletedAt: Date | null;
  status: 'draft' | 'in_review' | 'scheduled' | 'published' | 'archived';
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const solutionSchema = new Schema<ISolution>(
  {
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise', required: true, index: true },
    questionNumber: { type: Number, required: true },
    questionText: { type: String, required: true },
    blocks: [Schema.Types.Mixed],
    order: { type: Number, default: 0 },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    marks: { type: Number },
    hints: [{ type: String }],
    formulasUsed: [{ type: String }],
    commonMistakes: [{ type: String }],
    seoTitle: { type: String },
    seoDescription: { type: String },
    ogImage: { type: String },
    contentUpdatedAt: { type: Date, default: Date.now },
    isSample: { type: Boolean, default: false, index: true },
    version: { type: Number, default: 1 },
    noindex: { type: Boolean, default: false },
    canonicalOverride: { type: String },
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

solutionSchema.index({ exerciseId: 1, questionNumber: 1 });
solutionSchema.index({ exerciseId: 1, status: 1, deletedAt: 1, publishedAt: 1, order: 1 });
solutionSchema.index({ questionText: 'text' }, { weights: { questionText: 5 } });

export const Solution = model<ISolution>('Solution', solutionSchema);
