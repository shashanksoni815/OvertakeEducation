import { Schema, model, Document } from 'mongoose';

export interface ISiteSettings extends Document {
  popupEnabled: boolean;
  popupDelaySeconds: number;
  popupCooldownHours: number;
  popupHeadline: string;
  popupBenefits: string[];
  popupTitle?: string;
  popupSubtitle?: string;
  sameAs?: string[];
  ogDefaultImage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    popupEnabled: { type: Boolean, default: true },
    popupDelaySeconds: { type: Number, default: 10 },
    popupCooldownHours: { type: Number, default: 24 },
    popupHeadline: { type: String, default: 'Accelerate your board preparation.' },
    popupBenefits: {
      type: [String],
      default: [
        'Save bookmarks & pick up where you left off',
        'Track chapter & exercise completion progress',
        'Detailed step-by-step solutions with diagrams',
      ],
    },
    popupTitle: { type: String, default: 'Unlock Study Streaks & Free Bookmarks' },
    popupSubtitle: { type: String, default: 'Save difficult questions and track your NCERT chapter progress in one click.' },
    sameAs: { type: [String], default: [] },
    ogDefaultImage: { type: String },
  },
  { timestamps: true }
);

export const SiteSettings = model<ISiteSettings>('SiteSettings', siteSettingsSchema);
