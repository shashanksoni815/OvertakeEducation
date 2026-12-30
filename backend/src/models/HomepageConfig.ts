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

export interface IHomepageHero {
  badge?: string;
  titleLine1?: string;
  titleLine2?: string;
  subtitle?: string;
  searchPlaceholder?: string;
  primaryCtaLabel?: string;
  secondaryCtaLabel?: string;
  secondaryCtaUrl?: string;
  trustPills?: string[];
  showPreviewCard?: boolean;
}

export interface IHomepageFeature {
  title: string;
  description: string;
  iconName: string;
  color: string;
  enabled: boolean;
}

export interface IHomepageConfig extends Document {
  sections: IHomepageSectionConfig[];
  hero?: IHomepageHero;
  features: IHomepageFeature[];
  /** True once an admin has saved the features list (so an emptied list stays empty). */
  featuresCustomized?: boolean;
  manualStats: {
    studentsCount: number;
    solutionsCount: number;
    chaptersCount: number;
    exercisesCount: number;
    isManual: boolean;
  };
  faqs: IHomepageFAQ[];
  /** True once an admin has saved the FAQ list (so an emptied list stays empty). */
  faqsCustomized?: boolean;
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
    hero: {
      badge: { type: String },
      titleLine1: { type: String },
      titleLine2: { type: String },
      subtitle: { type: String },
      searchPlaceholder: { type: String },
      primaryCtaLabel: { type: String },
      secondaryCtaLabel: { type: String },
      secondaryCtaUrl: { type: String },
      trustPills: [{ type: String }],
      showPreviewCard: { type: Boolean },
    },
    features: [
      {
        title: { type: String, required: true },
        description: { type: String, default: '' },
        iconName: { type: String, default: 'free' },
        color: { type: String, default: '#4F46E5' },
        enabled: { type: Boolean, default: true },
      },
    ],
    featuresCustomized: { type: Boolean, default: false },
    faqsCustomized: { type: Boolean, default: false },
    manualStats: {
      studentsCount: { type: Number, default: 0 },
      solutionsCount: { type: Number, default: 0 },
      chaptersCount: { type: Number, default: 0 },
      exercisesCount: { type: Number, default: 0 },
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
