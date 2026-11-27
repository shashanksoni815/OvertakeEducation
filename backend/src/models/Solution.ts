import { Schema, model, Document, Types } from 'mongoose';
import type { ContentBlock } from '../types/blocks';

export interface ISolution extends Document {
  exerciseId: Types.ObjectId;
  questionNumber: number;
  questionText: string;
  blocks: ContentBlock[];
  order: number;
  isSample: boolean;
  status: 'draft' | 'scheduled' | 'published';
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const solutionSchema = new Schema<ISolution>(
  {
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise', required: true, index: true },
    questionNumber: { type: Number, required: true },
    questionText: { type: String, required: true },
    blocks: { type: [Schema.Types.Mixed], default: [] },
    order: { type: Number, default: 0 },
    isSample: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['draft', 'scheduled', 'published'], default: 'published', index: true },
    publishedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

solutionSchema.index({ exerciseId: 1, questionNumber: 1 });
solutionSchema.index({ questionText: 'text' }, { weights: { questionText: 5 } });

export const Solution = model<ISolution>('Solution', solutionSchema);
