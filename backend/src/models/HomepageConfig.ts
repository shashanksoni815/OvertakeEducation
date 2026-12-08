import { Schema, model, Document } from 'mongoose';

export interface IHomepageSectionConfig {
  id: string;
  name: string;
  enabled: boolean;
  order: number;
  title?: string;
  subtitle?: string;
}

export interface IHomepageTestimonial {
  name: string;
  role: string;
  quote: string;
  avatarUrl?: string;
  rating?: number;
  enabled: boolean;
}

export interface IHomepageFAQ {
  question: string;
  answer: string;
  enabled: boolean;
}

export interface IHomepageConfig extends Document {
  sections: IHomepageSectionConfig[];
  manualStats: {
    studentsCount: number;
    solutionsCount: number;
    chaptersCount: number;
    isManual: boolean;
  };
  faqs: IHomepageFAQ[];
  testimonials: IHomepageTestimonial[];
  createdAt: Date;
  updatedAt: Date;
}

const homepageConfigSchema = new Schema<IHomepageConfig>(
  {
    sections: [
      {
        id: { type: String, required: true },
        name: { type: String, required: true },
        enabled: { type: Boolean, default: true },
        order: { type: Number, required: true },
        title: { type: String },
        subtitle: { type: String },
      },
    ],
    manualStats: {
      studentsCount: { type: Number, default: 0 },
      solutionsCount: { type: Number, default: 0 },
      chaptersCount: { type: Number, default: 0 },
      isManual: { type: Boolean, default: false },
    },
    faqs: [
      {
        question: { type: String, required: true },
        answer: { type: String, required: true },
        enabled: { type: Boolean, default: true },
      },
    ],
    testimonials: [
      {
        name: { type: String, required: true },
        role: { type: String, required: true },
        quote: { type: String, required: true },
        avatarUrl: { type: String },
        rating: { type: Number, default: 5 },
        enabled: { type: Boolean, default: true },
      },
    ],
  },
  { timestamps: true }
);

export const HomepageConfig = model<IHomepageConfig>('HomepageConfig', homepageConfigSchema);
