import { Request, Response } from 'express';
import { z } from 'zod';
import { ContactMessage } from '../models/ContactMessage';
import { Subscriber } from '../models/Subscriber';
import { SiteSettings } from '../models/SiteSettings';
import { Banner } from '../models/Banner';
import { HomepageConfig } from '../models/HomepageConfig';
import { Chapter } from '../models/Chapter';
import { Solution } from '../models/Solution';
import { User } from '../models/User';
import { Exercise } from '../models/Exercise';
import { Subject } from '../models/Subject';
import { ClassLevel } from '../models/ClassLevel';
import { normalizeHomepage } from '../utils/homepageDefaults';
import {
  buildNewsletterConfirmTemplate,
  enqueueEmail,
  generateRawToken,
  hashOneTimeToken,
  signNewsletterUnsubscribeToken,
  verifyNewsletterUnsubscribeToken,
} from '../services/emailService';

const ContactSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please provide a valid email address'),
  subject: z.string().min(3, 'Subject must be at least 3 characters'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
  website: z.string().optional(), // Honeypot field
});

export async function submitContact(req: Request, res: Response): Promise<void> {
  const data = ContactSchema.parse(req.body);

  // Honeypot check: spambots fill hidden 'website' field
  if (data.website && data.website.trim().length > 0) {
    // Silently accept without saving
    res.json({ message: 'Thank you for reaching out! We will get back to you shortly.' });
    return;
  }

  await ContactMessage.create({
    name: data.name,
    email: data.email.toLowerCase(),
    subject: data.subject,
    message: data.message,
    status: 'new',
  });

  res.status(201).json({ message: 'Thank you for reaching out! We will get back to you shortly.' });
}

const NewsletterSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
  source: z.string().optional(),
});

export async function subscribeNewsletter(req: Request, res: Response): Promise<void> {
  const { email, source } = NewsletterSchema.parse(req.body);
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await Subscriber.findOne({ email: normalizedEmail });
  if (existing && (existing.status === 'active' || existing.status === 'subscribed')) {
    res.status(200).json({
      message: 'This email is already confirmed for Overtake Education updates.',
    });
    return;
  }

  const rawConfirmToken = generateRawToken();
  const confirmTokenHash = hashOneTimeToken(rawConfirmToken);
  const confirmExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const unsubscribeToken = signNewsletterUnsubscribeToken(normalizedEmail);

  await Subscriber.findOneAndUpdate(
    { email: normalizedEmail },
    {
      email: normalizedEmail,
      consentAt: new Date(),
      status: 'pending',
      confirmTokenHash,
      confirmExpiresAt,
      unsubscribeToken,
      source: source || 'footer',
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  const tpl = buildNewsletterConfirmTemplate(normalizedEmail, rawConfirmToken);
  await enqueueEmail({ to: normalizedEmail, ...tpl });

  res.status(200).json({
    pendingConfirmation: true,
    message: 'Please check your inbox to confirm your email subscription.',
  });
}

export async function confirmNewsletter(req: Request, res: Response): Promise<void> {
  const rawToken =
    typeof req.query.token === 'string'
      ? req.query.token
      : typeof (req.body as { token?: string })?.token === 'string'
        ? (req.body as { token: string }).token
        : '';

  if (!rawToken.trim()) {
    res.status(400).json({ error: 'Confirmation token is required.' });
    return;
  }

  const tokenHash = hashOneTimeToken(rawToken.trim());
  const subscriber = await Subscriber.findOne({
    confirmTokenHash: tokenHash,
    confirmExpiresAt: { $gte: new Date() },
  });

  if (!subscriber) {
    res.status(400).json({ error: 'This confirmation link is invalid or has expired.' });
    return;
  }

  subscriber.status = 'active';
  subscriber.consentAt = new Date();
  subscriber.confirmTokenHash = undefined;
  subscriber.confirmExpiresAt = undefined;
  await subscriber.save();

  res.json({ message: 'Subscription confirmed! Thank you for joining Overtake Education updates.' });
}

export async function unsubscribeNewsletter(req: Request, res: Response): Promise<void> {
  const rawToken =
    typeof req.query.token === 'string'
      ? req.query.token
      : typeof (req.body as { token?: string })?.token === 'string'
        ? (req.body as { token: string }).token
        : '';

  if (!rawToken.trim()) {
    res.status(400).json({ error: 'Unsubscribe token is required.' });
    return;
  }

  const verifiedEmail = verifyNewsletterUnsubscribeToken(rawToken.trim());
  if (!verifiedEmail) {
    res.status(400).json({ error: 'Invalid unsubscribe link.' });
    return;
  }

  await Subscriber.findOneAndUpdate(
    { email: verifiedEmail },
    { $set: { status: 'unsubscribed' }, $unset: { confirmTokenHash: 1, confirmExpiresAt: 1 } }
  );

  res.json({ message: 'You have been unsubscribed cleanly. Zero further emails will be sent.' });
}

export async function getPublicSiteConfig(_req: Request, res: Response): Promise<void> {
  const now = new Date();

  const [settings, banners, homepageRaw, counts] = await Promise.all([
    SiteSettings.findOne().lean(),
    Banner.find({
      enabled: true,
      $and: [
        { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
        { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
      ],
    })
      .select('text linkUrl linkLabel style')
      .lean(),
    HomepageConfig.findOne().lean(),
    Promise.all([
      User.countDocuments({ isActive: { $ne: false } }),
      Solution.countDocuments({ status: 'published', deletedAt: null }),
      Chapter.countDocuments({ status: 'published', deletedAt: null }),
      Exercise.countDocuments({ status: 'published', deletedAt: null }),
    ]),
  ]);

  const [totalStudents, totalSolutions, totalChapters, totalExercises] = counts;
  const homepage = normalizeHomepage(homepageRaw);

  // Live stats, unless the admin explicitly switched to manual numbers
  const stats = homepage.manualStats.isManual
    ? homepage.manualStats
    : {
        studentsCount: totalStudents,
        solutionsCount: totalSolutions,
        chaptersCount: totalChapters,
        exercisesCount: totalExercises,
        isManual: false,
      };

  const published = { status: 'published' as const, deletedAt: null };
  const [classes, subjectCounts, chapterCounts, exerciseCounts] = await Promise.all([
    ClassLevel.find(published)
      .select('level slug label isBoardPriority streamNote order')
      .sort({ level: 1 })
      .lean(),
    Subject.aggregate([{ $match: published }, { $group: { _id: '$classSlug', n: { $sum: 1 } } }]),
    Chapter.aggregate([{ $match: published }, { $group: { _id: '$classSlug', n: { $sum: 1 } } }]),
    Exercise.aggregate([{ $match: published }, { $group: { _id: '$classSlug', n: { $sum: 1 } } }]),
  ]);
  const countOf = (rows: Array<{ _id: string; n: number }>) =>
    new Map(rows.map((r) => [String(r._id), Number(r.n) || 0]));
  const subjectsBy = countOf(subjectCounts);
  const chaptersBy = countOf(chapterCounts);
  const exercisesBy = countOf(exerciseCounts);
  const classSummaries = classes.map((c) => ({
    level: c.level,
    slug: c.slug,
    label: c.label,
    isBoardPriority: Boolean(c.isBoardPriority),
    streamNote: c.streamNote || '',
    subjectsCount: subjectsBy.get(c.slug) ?? 0,
    chaptersCount: chaptersBy.get(c.slug) ?? 0,
    exercisesCount: exercisesBy.get(c.slug) ?? 0,
  }));

  res.set('Cache-Control', 'public, max-age=60');
  res.json({
    data: {
      popup: settings || {
        popupEnabled: true,
        popupDelaySeconds: 10,
        popupCooldownHours: 24,
        popupHeadline: 'Accelerate your board preparation.',
        popupBenefits: [
          'Save bookmarks & pick up where you left off',
          'Track chapter & exercise completion progress',
          'Detailed step-by-step solutions with diagrams',
        ],
      },
      sameAs: settings?.sameAs?.filter(Boolean) || [],
      ogDefaultImage: settings?.ogDefaultImage || undefined,
      banners: banners || [],
      homepage: {
        // Ordered list incl. disabled entries so the client knows the full layout
        sections: homepage.sections.map(({ id, enabled, order, title, subtitle }) => ({
          id,
          enabled,
          order,
          title,
          subtitle,
        })),
        hero: homepage.hero,
        features: homepage.features.filter((f) => f.enabled),
        stats,
        faqs: homepage.faqs.filter((f) => f.enabled),
        testimonials: homepage.testimonials.filter((t) => t.enabled),
        classes: classSummaries,
      },
    },
  });
}
