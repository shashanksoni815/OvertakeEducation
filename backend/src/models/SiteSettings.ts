import { Schema, model, Document } from 'mongoose';

export interface ISiteSettings extends Document {
  popupEnabled: boolean;
  popupDelaySeconds: number;
  popupTitle: string;
  popupSubtitle: string;
  createdAt: Date;
  updatedAt: Date;
}

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    popupEnabled: { type: Boolean, default: true },
    popupDelaySeconds: { type: Number, default: 10 },
    popupTitle: { type: String, default: 'Unlock Study Streaks & Free Bookmarks' },
    popupSubtitle: { type: String, default: 'Save difficult questions and track your NCERT chapter progress in one click.' },
  },
  { timestamps: true }
);

export const SiteSettings = model<ISiteSettings>('SiteSettings', siteSettingsSchema);
