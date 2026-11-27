import { Schema, model, Document, Types } from 'mongoose';

export interface IProgress extends Document {
  userId: Types.ObjectId;
  exerciseId: Types.ObjectId;
  chapterId: Types.ObjectId;
  subjectId: Types.ObjectId;
  classSlug: string;
  subjectSlug: string;
  chapterSlug: string;
  exerciseSlug: string;
  completed: boolean;
  completedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const progressSchema = new Schema<IProgress>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise', required: true, index: true },
    chapterId: { type: Schema.Types.ObjectId, ref: 'Chapter', required: true, index: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    classSlug: { type: String, required: true },
    subjectSlug: { type: String, required: true },
    chapterSlug: { type: String, required: true },
    exerciseSlug: { type: String, required: true },
    completed: { type: Boolean, default: true },
    completedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

progressSchema.index({ userId: 1, exerciseId: 1 }, { unique: true });

export const Progress = model<IProgress>('Progress', progressSchema);
