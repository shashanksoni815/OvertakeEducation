import { Schema, model, Document, Types } from 'mongoose';

export interface IBookmark extends Document {
  userId: Types.ObjectId;
  targetType: 'chapter' | 'exercise' | 'solution';
  chapterId: Types.ObjectId;
  exerciseId?: Types.ObjectId;
  solutionId?: Types.ObjectId;
  classSlug: string;
  subjectSlug: string;
  chapterSlug: string;
  exerciseSlug?: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

const bookmarkSchema = new Schema<IBookmark>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: { type: String, enum: ['chapter', 'exercise', 'solution'], required: true },
    chapterId: { type: Schema.Types.ObjectId, ref: 'Chapter', required: true },
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise' },
    solutionId: { type: Schema.Types.ObjectId, ref: 'Solution' },
    classSlug: { type: String, required: true },
    subjectSlug: { type: String, required: true },
    chapterSlug: { type: String, required: true },
    exerciseSlug: { type: String },
    title: { type: String, required: true },
  },
  { timestamps: true }
);

bookmarkSchema.index(
  { userId: 1, targetType: 1, chapterId: 1, exerciseId: 1, solutionId: 1 },
  { unique: true }
);

export const Bookmark = model<IBookmark>('Bookmark', bookmarkSchema);
