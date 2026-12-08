import { Schema, model, Document, Types } from 'mongoose';

export interface IDailyQuestionAttempt extends Document {
  userId: Types.ObjectId;
  classSlug: string;
  dateKey: string;
  questionId: Types.ObjectId;
  selectedOptionId: string;
  isCorrect: boolean;
  answeredAt: Date;
}

const dailyQuestionAttemptSchema = new Schema<IDailyQuestionAttempt>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    classSlug: { type: String, required: true, lowercase: true, trim: true },
    dateKey: { type: String, required: true, trim: true },
    questionId: { type: Schema.Types.ObjectId, ref: 'QuizQuestion', required: true },
    selectedOptionId: { type: String, required: true },
    isCorrect: { type: Boolean, required: true },
    answeredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// First answer per day counts (idempotent per user, class, and IST day)
dailyQuestionAttemptSchema.index({ userId: 1, classSlug: 1, dateKey: 1 }, { unique: true });

export const DailyQuestionAttempt = model<IDailyQuestionAttempt>(
  'DailyQuestionAttempt',
  dailyQuestionAttemptSchema
);
