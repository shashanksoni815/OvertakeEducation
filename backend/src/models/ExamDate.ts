import { Schema, model, Document } from 'mongoose';

export interface IExamDate extends Document {
  name: string;
  examDate: Date;
  classLevel: number;
  board?: 'cbse' | 'mp-board' | null;
  enabled: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const examDateSchema = new Schema<IExamDate>(
  {
    name: { type: String, required: true, trim: true },
    examDate: { type: Date, required: true, index: true },
    classLevel: { type: Number, required: true, min: 6, max: 12, index: true },
    board: {
      type: String,
      enum: ['cbse', 'mp-board', null],
      default: null,
    },
    enabled: { type: Boolean, default: true, index: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

examDateSchema.index({ enabled: 1, examDate: 1, classLevel: 1 });

export const ExamDate = model<IExamDate>('ExamDate', examDateSchema);
