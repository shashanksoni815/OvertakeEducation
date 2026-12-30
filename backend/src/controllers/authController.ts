import { Request, Response } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { AuthRequest } from '../middleware/auth';
import { IUser, User } from '../models/User';
import { deleteUserCascade } from '../services/accountService';
import {
  buildAccountDeletedTemplate,
  buildPasswordResetTemplate,
  buildVerifyEmailTemplate,
  enqueueEmail,
  generateRawToken,
  hashOneTimeToken,
} from '../services/emailService';
import {
  CURRENT_GUARDIAN_NOTICE_VERSION,
  getGuardianVerifier,
  isGuardianConsentRequired,
} from '../services/guardianVerifier';

const RegisterSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  ageBand: z.enum(['under_18', '18_plus']).optional(),
  preferredClass: z.number().int().min(6).max(12).optional(),
  preferredBoard: z.enum(['cbse', 'mp-board']).optional(),
  guardianEmail: z.string().email('Valid guardian email is required').optional(),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function generateTokens(user: {
  _id: unknown;
  email: string;
  role: string;
  tokenVersion?: number;
}) {
  const accessSecret =
    process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
  const refreshSecret =
    process.env.JWT_REFRESH_SECRET || 'overtake_refresh_secret_super_secure_key_456';
  const tokenVersion = user.tokenVersion ?? 0;

  const accessToken = jwt.sign(
    { userId: String(user._id), email: user.email, role: user.role, tokenVersion },
    accessSecret,
    { expiresIn: '15m' }
  );

  const refreshToken = jwt.sign(
    { userId: String(user._id), tokenVersion },
    refreshSecret,
    { expiresIn: '7d' }
  );

  return { accessToken, refreshToken };
}

function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000,
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function serializeUserDto(user: Pick<
  IUser,
  | '_id'
  | 'name'
  | 'email'
  | 'role'
  | 'preferredBoard'
  | 'preferredClass'
  | 'isEmailVerified'
  | 'ageBand'
  | 'accountStatus'
>) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    preferredBoard: user.preferredBoard || 'cbse',
    preferredClass: user.preferredClass || 10,
    isEmailVerified: Boolean(user.isEmailVerified),
    ageBand: user.ageBand ?? null,
    accountStatus: user.accountStatus || 'active',
  };
}

export async function getAuthConfig(_req: Request, res: Response): Promise<void> {
  res.json({
    data: {
      guardianConsentRequired: isGuardianConsentRequired(),
      noticeVersion: CURRENT_GUARDIAN_NOTICE_VERSION,
    },
  });
}

export async function register(req: Request, res: Response): Promise<void> {
  const data = RegisterSchema.parse(req.body);
  const normalizedEmail = data.email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    res.status(400).json({ error: 'An account with this email already exists' });
    return;
  }

  const requiresGuardian =
    isGuardianConsentRequired() && data.ageBand === 'under_18';

  if (requiresGuardian && !data.guardianEmail) {
    res.status(400).json({
      error: 'A parent or guardian email address is required for students under 18.',
    });
    return;
  }

  const rawVerifyToken = generateRawToken();
  const verifyTokenHash = hashOneTimeToken(rawVerifyToken);
  const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  let guardianFields: Record<string, unknown> = {};
  if (requiresGuardian && data.guardianEmail) {
    const challenge = await getGuardianVerifier().initiateConsent({
      studentName: data.name,
      guardianEmail: data.guardianEmail,
    });
    guardianFields = {
      accountStatus: 'pending_guardian_consent',
      guardianEmail: data.guardianEmail.toLowerCase().trim(),
      guardianConsentTokenHash: challenge.consentTokenHash,
      guardianConsentExpiresAt: challenge.expiresAt,
      guardianWithdrawTokenHash: challenge.withdrawTokenHash,
      guardianNoticeVersion: challenge.noticeVersion,
    };
  }

  const user = await User.create({
    name: data.name,
    email: normalizedEmail,
    password: data.password,
    role: 'student',
    isEmailVerified: false,
    emailVerificationTokenHash: verifyTokenHash,
    emailVerificationExpiresAt: verifyExpires,
    ageBand: data.ageBand ?? null,
    preferredClass: data.preferredClass ?? 10,
    preferredBoard: data.preferredBoard ?? 'cbse',
    consents: [
      {
        type: 'account_terms',
        noticeVersion: CURRENT_GUARDIAN_NOTICE_VERSION,
        consentedAt: new Date(),
      },
    ],
    ...guardianFields,
  });

  const verifyTpl = buildVerifyEmailTemplate(user.name, rawVerifyToken);
  await enqueueEmail({ to: user.email, ...verifyTpl });

  if (requiresGuardian) {
    res.status(201).json({
      pendingGuardianConsent: true,
      user: serializeUserDto(user),
      message:
        'Account created. We emailed your parent or guardian to approve your account before dashboard features unlock.',
    });
    return;
  }

  const { accessToken, refreshToken } = generateTokens(user);
  setAuthCookies(res, accessToken, refreshToken);

  res.status(201).json({
    user: serializeUserDto(user),
    accessToken,
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const data = LoginSchema.parse(req.body);

  const user = await User.findOne({ email: data.email.toLowerCase().trim() });
  if (!user || !user.isActive) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const isMatch = await user.comparePassword(data.password);
  if (!isMatch) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  if (user.accountStatus === 'pending_guardian_consent') {
    res.status(403).json({
      error:
        'Parent or guardian confirmation is still pending. Check the guardian email inbox or continue browsing NCERT solutions without logging in.',
      code: 'GUARDIAN_CONSENT_REQUIRED',
    });
    return;
  }

  const { accessToken, refreshToken } = generateTokens(user);
  setAuthCookies(res, accessToken, refreshToken);

  res.status(200).json({
    user: serializeUserDto(user),
    accessToken,
  });
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.status(200).json({ message: 'Logged out successfully' });
}

export async function getMe(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }

  const user = await User.findById(req.user.userId).select('-password');
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.status(200).json({
    user: serializeUserDto(user),
  });
}

export async function refreshToken(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.refreshToken;
  if (!token) {
    res.status(401).json({ error: 'Refresh token required' });
    return;
  }

  try {
    const refreshSecret =
      process.env.JWT_REFRESH_SECRET || 'overtake_refresh_secret_super_secure_key_456';
    const decoded = jwt.verify(token, refreshSecret) as {
      userId: string;
      tokenVersion?: number;
    };

    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive || user.accountStatus === 'pending_guardian_consent') {
      res.status(401).json({ error: 'Session is not active' });
      return;
    }

    if (
      decoded.tokenVersion !== undefined &&
      user.tokenVersion !== undefined &&
      decoded.tokenVersion < user.tokenVersion
    ) {
      res.status(401).json({ error: 'Session expired. Please sign in again.' });
      return;
    }

    const tokens = generateTokens(user);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    res.status(200).json({ accessToken: tokens.accessToken });
  } catch {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
}

export async function verifyEmail(req: Request, res: Response): Promise<void> {
  const rawToken =
    typeof req.query.token === 'string'
      ? req.query.token
      : typeof (req.body as { token?: string })?.token === 'string'
        ? (req.body as { token: string }).token
        : '';

  if (!rawToken.trim()) {
    res.status(400).json({ error: 'Verification token is required' });
    return;
  }

  const tokenHash = hashOneTimeToken(rawToken.trim());
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gte: new Date() },
  });

  if (!user) {
    res.status(400).json({ error: 'This verification link is invalid or has expired.' });
    return;
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();

  res.json({ message: 'Email verified successfully! Thank you.' });
}

export async function resendVerification(req: Request, res: Response): Promise<void> {
  const { email } = z.object({ email: z.string().email() }).parse(req.body);
  const genericMsg =
    'If an unverified account exists for that email, we sent a fresh verification link.';

  const user = await User.findOne({ email: email.toLowerCase().trim(), isActive: { $ne: false } });
  if (user && !user.isEmailVerified) {
    const rawToken = generateRawToken();
    user.emailVerificationTokenHash = hashOneTimeToken(rawToken);
    user.emailVerificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const tpl = buildVerifyEmailTemplate(user.name, rawToken);
    await enqueueEmail({ to: user.email, ...tpl });
  }

  res.json({ message: genericMsg });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const { email } = z.object({ email: z.string().email() }).parse(req.body);
  // Generic response prevents account enumeration
  const genericMsg =
    'If an account exists for that email, a password reset link has been sent.';

  const user = await User.findOne({ email: email.toLowerCase().trim(), isActive: { $ne: false } });
  if (user) {
    const rawToken = generateRawToken();
    user.passwordResetTokenHash = hashOneTimeToken(rawToken);
    user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry
    await user.save();

    const tpl = buildPasswordResetTemplate(rawToken);
    await enqueueEmail({ to: user.email, ...tpl });
  }

  res.json({ message: genericMsg });
}

const ResetPasswordSchema = z.object({
  token: z.string().min(10, 'Invalid reset token'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const data = ResetPasswordSchema.parse(req.body);
  const tokenHash = hashOneTimeToken(data.token.trim());

  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gte: new Date() },
    isActive: { $ne: false },
  });

  if (!user) {
    res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
    return;
  }

  user.password = data.password;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  // Revoke all existing JWT sessions immediately
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.json({
    message: 'Password updated successfully. Please sign in with your new password.',
  });
}

export async function confirmGuardianConsent(req: Request, res: Response): Promise<void> {
  const rawToken =
    typeof req.query.token === 'string'
      ? req.query.token
      : typeof (req.body as { token?: string })?.token === 'string'
        ? (req.body as { token: string }).token
        : '';

  if (!rawToken.trim()) {
    res.status(400).json({ error: 'Guardian consent token is required.' });
    return;
  }

  const tokenHash = hashOneTimeToken(rawToken.trim());
  const user = await User.findOne({
    guardianConsentTokenHash: tokenHash,
    guardianConsentExpiresAt: { $gte: new Date() },
  });

  if (!user) {
    res.status(400).json({ error: 'This guardian consent link is invalid or has expired.' });
    return;
  }

  const noticeVersion = user.guardianNoticeVersion || CURRENT_GUARDIAN_NOTICE_VERSION;
  const now = new Date();
  user.accountStatus = 'active';
  user.guardianConsentAt = now;
  user.guardianConsentTokenHash = undefined;
  user.guardianConsentExpiresAt = undefined;
  user.consents.push({
    type: 'guardian_consent',
    noticeVersion,
    consentedAt: now,
  });
  await user.save();

  res.json({
    message: 'Parent/guardian consent confirmed. The student account is now active.',
    noticeVersion,
  });
}

export async function withdrawGuardianConsent(req: Request, res: Response): Promise<void> {
  const rawToken =
    typeof req.query.token === 'string'
      ? req.query.token
      : typeof (req.body as { token?: string })?.token === 'string'
        ? (req.body as { token: string }).token
        : '';

  if (!rawToken.trim()) {
    res.status(400).json({ error: 'Guardian withdrawal token is required.' });
    return;
  }

  const tokenHash = hashOneTimeToken(rawToken.trim());
  const user = await User.findOne({ guardianWithdrawTokenHash: tokenHash }).lean();

  if (!user) {
    res.status(404).json({ error: 'This withdrawal link is invalid or has already been used.' });
    return;
  }

  const deleted = await deleteUserCascade(String(user._id));
  if (deleted) {
    const tpl = buildAccountDeletedTemplate(deleted.name);
    await enqueueEmail({ to: deleted.email, ...tpl });
    if (user.guardianEmail) {
      await enqueueEmail({ to: user.guardianEmail, ...tpl });
    }
  }

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.json({
    message: 'Consent withdrawn and the student account and all data have been permanently deleted.',
  });
}
