import { Schema, model, Document, Types } from 'mongoose';
import type { ContentBlock } from '../types/blocks';

export interface ISolutionRevision extends Document {
  solutionId: Types.ObjectId;
  version: number;
  blocks: ContentBlock[];
  questionText: string;
  savedBy: Types.ObjectId;
  note?: string;
  createdAt: Date;
}

const solutionRevisionSchema = new Schema<ISolutionRevision>(
  {
    solutionId: { type: Schema.Types.ObjectId, ref: 'Solution', required: true, index: true },
    version: { type: Number, required: true },
    blocks: [Schema.Types.Mixed],
    questionText: { type: String, required: true },
    savedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

solutionRevisionSchema.index({ solutionId: 1, version: -1 });

export const SolutionRevision = model<ISolutionRevision>('SolutionRevision', solutionRevisionSchema);
