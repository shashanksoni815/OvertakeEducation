import { Schema, model, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUserStreak {
  count: number;
  longestStreak: number;
  lastActiveDate?: string;
  activeDays: string[];
}

export interface IUserStats {
  dailyCorrectCount: number;
  dailyAttemptCount: number;
  quizzesCompleted: number;
}

export interface IUserConsent {
  type: string;
  noticeVersion: string;
  consentedAt: Date;
}

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  role: 'student' | 'editor' | 'admin' | 'superadmin';
  isActive: boolean;
  isEmailVerified: boolean;
  emailVerificationTokenHash?: string;
  emailVerificationExpiresAt?: Date;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  ageBand?: 'under_18' | '18_plus' | null;
  accountStatus: 'active' | 'pending_guardian_consent';
  guardianEmail?: string;
  guardianConsentTokenHash?: string;
  guardianConsentExpiresAt?: Date;
  guardianWithdrawTokenHash?: string;
  guardianNoticeVersion?: string;
  guardianConsentAt?: Date;
  consents: IUserConsent[];
  tokenVersion: number;
  preferredBoard?: 'cbse' | 'mp-board';
  preferredClass?: number;
  streak: IUserStreak;
  stats: IUserStats;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ['student', 'editor', 'admin', 'superadmin'],
      default: 'student',
      index: true,
    },
    isActive: { type: Boolean, default: true, index: true },
    isEmailVerified: { type: Boolean, default: false, index: true },
    emailVerificationTokenHash: { type: String, index: true },
    emailVerificationExpiresAt: { type: Date },
    passwordResetTokenHash: { type: String, index: true },
    passwordResetExpiresAt: { type: Date },
    ageBand: {
      type: String,
      enum: ['under_18', '18_plus', null],
      default: null,
    },
    accountStatus: {
      type: String,
      enum: ['active', 'pending_guardian_consent'],
      default: 'active',
      index: true,
    },
    guardianEmail: { type: String, lowercase: true, trim: true },
    guardianConsentTokenHash: { type: String, index: true },
    guardianConsentExpiresAt: { type: Date },
    guardianWithdrawTokenHash: { type: String, index: true },
    guardianNoticeVersion: { type: String },
    guardianConsentAt: { type: Date },
    consents: [
      {
        type: { type: String, required: true },
        noticeVersion: { type: String, required: true },
        consentedAt: { type: Date, default: Date.now },
      },
    ],
    tokenVersion: { type: Number, default: 0 },
    preferredBoard: {
      type: String,
      enum: ['cbse', 'mp-board'],
      default: 'cbse',
    },
    preferredClass: {
      type: Number,
      min: 6,
      max: 12,
      default: 10,
    },
    streak: {
      count: { type: Number, default: 0, min: 0 },
      longestStreak: { type: Number, default: 0, min: 0 },
      lastActiveDate: { type: String, default: undefined },
      activeDays: { type: [String], default: [] },
    },
    stats: {
      dailyCorrectCount: { type: Number, default: 0, min: 0 },
      dailyAttemptCount: { type: Number, default: 0, min: 0 },
      quizzesCompleted: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidate, this.password);
};

export const User = model<IUser>('User', userSchema);
