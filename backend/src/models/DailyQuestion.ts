import { Schema, model, Document, Types } from 'mongoose';

export interface IDailyQuestion extends Document {
  classSlug: string;
  dateKey: string; // IST YYYY-MM-DD
  questionId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const dailyQuestionSchema = new Schema<IDailyQuestion>(
  {
    classSlug: { type: String, required: true, lowercase: true, trim: true },
    dateKey: { type: String, required: true, trim: true },
    questionId: { type: Schema.Types.ObjectId, ref: 'QuizQuestion', required: true },
  },
  { timestamps: true }
);

dailyQuestionSchema.index({ classSlug: 1, dateKey: 1 }, { unique: true });

export const DailyQuestion = model<IDailyQuestion>('DailyQuestion', dailyQuestionSchema);
