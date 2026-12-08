import { Schema, model, Document, Types } from 'mongoose';

export interface IMedia extends Document {
  publicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  originalName: string;
  defaultAlt: string;
  folder: string;
  uploadedBy: Types.ObjectId;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const mediaSchema = new Schema<IMedia>(
  {
    publicId: { type: String, required: true, unique: true, index: true },
    secureUrl: { type: String, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    format: { type: String, required: true },
    bytes: { type: Number, required: true },
    originalName: { type: String, required: true },
    defaultAlt: { type: String, required: true, trim: true },
    folder: { type: String, default: 'overtake-education/general' },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

mediaSchema.index({ originalName: 'text', defaultAlt: 'text' });

export const Media = model<IMedia>('Media', mediaSchema);
