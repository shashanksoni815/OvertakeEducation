import { Schema, model, Document, Types } from 'mongoose';

export interface IQuizOption {
  id: string;
  markdown: string;
  isCorrect: boolean;
}

export interface IQuizQuestion extends Document {
  questionMarkdown: string;
  options: IQuizOption[];
  explanationMarkdown: string;
  classSlug: string;
  subjectSlug: string;
  chapterSlug?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  isSample: boolean;
  status: 'draft' | 'in_review' | 'scheduled' | 'published' | 'archived';
  publishedAt: Date;
  deletedAt: Date | null;
  version: number;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const quizOptionSchema = new Schema<IQuizOption>(
  {
    id: { type: String, required: true, trim: true },
    markdown: { type: String, required: true, trim: true },
    isCorrect: { type: Boolean, required: true, default: false },
  },
  { _id: false }
);

const quizQuestionSchema = new Schema<IQuizQuestion>(
  {
    questionMarkdown: { type: String, required: true, trim: true },
    options: {
      type: [quizOptionSchema],
      required: true,
      validate: {
        validator: (opts: IQuizOption[]) =>
          Array.isArray(opts) &&
          opts.length >= 2 &&
          opts.length <= 6 &&
          opts.filter((o) => o.isCorrect).length === 1,
        message: 'Question must have 2 to 6 options with exactly one correct option.',
      },
    },
    explanationMarkdown: { type: String, required: true, trim: true },
    classSlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    subjectSlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    chapterSlug: { type: String, lowercase: true, trim: true, index: true },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    isSample: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ['draft', 'in_review', 'scheduled', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    publishedAt: { type: Date, default: Date.now, index: true },
    deletedAt: { type: Date, default: null, index: true },
    version: { type: Number, default: 1 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

quizQuestionSchema.index({ status: 1, deletedAt: 1, publishedAt: 1, classSlug: 1, subjectSlug: 1, chapterSlug: 1 });

export const QuizQuestion = model<IQuizQuestion>('QuizQuestion', quizQuestionSchema);
