import { Schema, model, Document } from 'mongoose';

export interface IRedirect extends Document {
  fromPath: string;
  toPath: string;
  statusCode: number;
  createdAt: Date;
}

const redirectSchema = new Schema<IRedirect>(
  {
    fromPath: { type: String, required: true, unique: true, index: true },
    toPath: { type: String, required: true },
    statusCode: { type: Number, default: 301 },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

export const Redirect = model<IRedirect>('Redirect', redirectSchema);
