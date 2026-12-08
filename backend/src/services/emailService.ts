import crypto from 'node:crypto';
import nodemailer, { type Transporter } from 'nodemailer';
import { logger } from '../utils/logger';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailProvider {
  name: string;
  send(message: EmailMessage): Promise<void>;
}

const capturedTestEmails: EmailMessage[] = [];
let providerOverride: EmailProvider | null = null;

export function setEmailProviderForTests(provider: EmailProvider | null): void {
  providerOverride = provider;
}

export function getSentEmailsForTests(): EmailMessage[] {
  return [...capturedTestEmails];
}

export function clearSentEmailsForTests(): void {
  capturedTestEmails.length = 0;
}

class ConsoleEmailProvider implements EmailProvider {
  name = 'console';
  async send(message: EmailMessage): Promise<void> {
    capturedTestEmails.push(message);
    if (process.env.NODE_ENV !== 'test') {
      logger.info(
        { provider: 'console', subject: message.subject, textPreview: message.text.slice(0, 140) },
        'Console email dispatched (email address scrubbed from structured log)'
      );
      if (process.env.NODE_ENV === 'development') {
        console.log(`\n📧 [DEV EMAIL] To: ${message.to}\nSubject: ${message.subject}\n${message.text}\n`);
      }
    }
  }
}

class SmtpEmailProvider implements EmailProvider {
  name = 'smtp';
  private transporter: Transporter;
  private from: string;

  constructor() {
    const port = Number(process.env.SMTP_PORT || 587);
    this.from = process.env.EMAIL_FROM || 'Overtake Education <noreply@overtakeeducation.in>';
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }

  async send(message: EmailMessage): Promise<void> {
    capturedTestEmails.push(message);
    await this.transporter.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  }
}

export function resolveEmailProvider(): EmailProvider {
  if (providerOverride) return providerOverride;
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.SMTP_HOST &&
    process.env.SMTP_HOST.trim().length > 0
  ) {
    return new SmtpEmailProvider();
  }
  return new ConsoleEmailProvider();
}

interface QueuedEmail {
  message: EmailMessage;
  attempts: number;
}

const emailQueue: QueuedEmail[] = [];
let draining = false;

async function drainQueue(): Promise<void> {
  if (draining) return;
  draining = true;
  try {
    while (emailQueue.length > 0) {
      const job = emailQueue.shift()!;
      const provider = resolveEmailProvider();
      try {
        await provider.send(job.message);
      } catch (err) {
        job.attempts += 1;
        if (job.attempts < 3) {
          emailQueue.push(job);
          await new Promise((r) => setTimeout(r, 150 * job.attempts));
        } else {
          logger.error({ provider: provider.name, err: String(err) }, 'Email delivery failed after 3 attempts');
        }
      }
    }
  } finally {
    draining = false;
  }
}

export async function enqueueEmail(message: EmailMessage): Promise<void> {
  emailQueue.push({ message, attempts: 0 });
  await drainQueue();
}

export function hashOneTimeToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function generateRawToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

function getUnsubscribeSecret(): string {
  return process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
}

export function signNewsletterUnsubscribeToken(email: string): string {
  const normalized = email.toLowerCase().trim();
  const sig = crypto
    .createHmac('sha256', getUnsubscribeSecret())
    .update(normalized)
    .digest('hex');
  return `${Buffer.from(normalized, 'utf8').toString('base64url')}.${sig}`;
}

export function verifyNewsletterUnsubscribeToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  try {
    const email = Buffer.from(parts[0], 'base64url').toString('utf8').toLowerCase().trim();
    const expected = crypto
      .createHmac('sha256', getUnsubscribeSecret())
      .update(email)
      .digest('hex');
    const a = Buffer.from(parts[1], 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return email;
  } catch {
    return null;
  }
}

function getBaseSiteUrl(): string {
  return (
    process.env.SITE_URL ||
    process.env.CLIENT_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')
  ).replace(/\/+$/, '');
}

function wrapHtmlLayout(title: string, bodyHtml: string, footerHtml = ''): string {
  return `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#F8FAFF;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;padding:28px;">
    <tr><td>
      <p style="margin:0 0 12px;font-size:13px;font-weight:700;color:#4F46E5;letter-spacing:0.04em;text-transform:uppercase;">Overtake Education</p>
      <h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;color:#0F172A;">${title}</h1>
      <div style="font-size:14px;line-height:1.6;color:#334155;">${bodyHtml}</div>
      <hr style="border:none;border-top:1px solid #E2E8F0;margin:24px 0 14px;" />
      <p style="margin:0;font-size:12px;color:#64748B;">Overtake Education — Free NCERT Learning Platform (Classes 6–12). ${footerHtml}</p>
    </td></tr>
  </table>
</body>
</html>`;
}

export function buildVerifyEmailTemplate(name: string, rawToken: string): Omit<EmailMessage, 'to'> {
  const url = `${getBaseSiteUrl()}/verify-email?token=${encodeURIComponent(rawToken)}`;
  return {
    subject: 'Verify your Overtake Education email',
    html: wrapHtmlLayout(
      'Verify your email address',
      `<p>Hi ${name},</p><p>Thanks for joining Overtake Education. Please confirm your email address using the button below (valid for 24 hours):</p><p style="margin:20px 0;"><a href="${url}" style="display:inline-block;background:#4F46E5;color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">Verify Email</a></p><p style="font-size:12px;color:#64748B;">Or paste this link: ${url}</p>`
    ),
    text: `Hi ${name},\n\nPlease confirm your Overtake Education email address (valid for 24 hours):\n${url}\n`,
  };
}

export function buildPasswordResetTemplate(rawToken: string): Omit<EmailMessage, 'to'> {
  const url = `${getBaseSiteUrl()}/reset-password?token=${encodeURIComponent(rawToken)}`;
  return {
    subject: 'Reset your Overtake Education password',
    html: wrapHtmlLayout(
      'Reset your password',
      `<p>We received a request to reset your Overtake Education password. This one-time link expires in 1 hour.</p><p style="margin:20px 0;"><a href="${url}" style="display:inline-block;background:#4F46E5;color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">Reset Password</a></p><p>If you did not request this, you can safely ignore this email.</p><p style="font-size:12px;color:#64748B;">Link: ${url}</p>`
    ),
    text: `Reset your Overtake Education password (valid for 1 hour):\n${url}\n\nIf you did not request this, you can ignore this message.`,
  };
}

export function buildNewsletterConfirmTemplate(
  email: string,
  rawConfirmToken: string
): Omit<EmailMessage, 'to'> {
  const base = getBaseSiteUrl();
  const confirmUrl = `${base}/newsletter-confirm?token=${encodeURIComponent(rawConfirmToken)}`;
  const unsubToken = signNewsletterUnsubscribeToken(email);
  const unsubUrl = `${base}/unsubscribe?token=${encodeURIComponent(unsubToken)}`;
  return {
    subject: 'Confirm your Overtake Education study updates subscription',
    html: wrapHtmlLayout(
      'Confirm your study updates subscription',
      `<p>Please confirm you would like to receive free NCERT chapter alerts and exam prep updates from Overtake Education:</p><p style="margin:20px 0;"><a href="${confirmUrl}" style="display:inline-block;background:#FF8A00;color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">Confirm Subscription</a></p>`,
      `Not interested? <a href="${unsubUrl}" style="color:#4F46E5;">Unsubscribe in one click</a>.`
    ),
    text: `Confirm your Overtake Education study updates subscription:\n${confirmUrl}\n\nTo unsubscribe anytime:\n${unsubUrl}\n`,
  };
}

export function buildGuardianConsentTemplate(opts: {
  studentName: string;
  consentToken: string;
  withdrawToken: string;
  noticeVersion: string;
}): Omit<EmailMessage, 'to'> {
  const base = getBaseSiteUrl();
  const approveUrl = `${base}/guardian-consent?action=approve&token=${encodeURIComponent(opts.consentToken)}`;
  const withdrawUrl = `${base}/guardian-consent?action=withdraw&token=${encodeURIComponent(opts.withdrawToken)}`;
  return {
    subject: `Parent/Guardian permission needed for ${opts.studentName} on Overtake Education`,
    html: wrapHtmlLayout(
      'Parent or Guardian Consent Request',
      `<p>Hello,</p><p><strong>${opts.studentName}</strong> created a free student account on <strong>Overtake Education</strong> and indicated they are under 18.</p><p>What we collect: only their display name, email address, selected class/board, and explicit study progress (completed exercises, bookmarks, and private badges). We show <strong>no ads, no third-party trackers, and no public leaderboards</strong>.</p><p style="margin:20px 0;"><a href="${approveUrl}" style="display:inline-block;background:#10B981;color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">Approve Student Account</a></p><p>Notice version: ${opts.noticeVersion}.</p><p>You may withdraw consent and delete this account and all associated data at any time: <a href="${withdrawUrl}" style="color:#E11D48;">Withdraw Consent &amp; Delete Account</a>.</p>`
    ),
    text: `Hello,\n\n${opts.studentName} requested a student account on Overtake Education (under 18).\nWe collect only display name, email, class/board, and explicit study progress. Zero ads or third-party trackers.\n\nApprove account (${opts.noticeVersion}):\n${approveUrl}\n\nWithdraw consent and delete all account data anytime:\n${withdrawUrl}\n`,
  };
}

export function buildAccountDeletedTemplate(name: string): Omit<EmailMessage, 'to'> {
  return {
    subject: 'Your Overtake Education account has been deleted',
    html: wrapHtmlLayout(
      'Account deleted',
      `<p>Hi ${name},</p><p>Your Overtake Education account and all associated progress, bookmarks, badges, recent views, and quiz attempts have been permanently removed as requested.</p><p>All NCERT study pages remain freely readable without an account anytime.</p>`
    ),
    text: `Hi ${name},\n\nYour Overtake Education account and all associated data have been permanently deleted. Public NCERT solutions remain freely readable anytime.`,
  };
}
