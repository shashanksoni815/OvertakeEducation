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
});

export async function subscribeNewsletter(req: Request, res: Response): Promise<void> {
  const { email } = NewsletterSchema.parse(req.body);
  const normalizedEmail = email.toLowerCase().trim();

  // Find or create subscriber
  await Subscriber.findOneAndUpdate(
    { email: normalizedEmail },
    {
      email: normalizedEmail,
      consentAt: new Date(),
      status: 'subscribed',
      source: 'footer',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({ message: 'Thank you for subscribing to Overtake Education updates!' });
}

export async function getPublicSiteConfig(_req: Request, res: Response): Promise<void> {
  const now = new Date();

  const [settings, banners, homepage, counts] = await Promise.all([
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
      User.countDocuments({ isActive: true }),
      Solution.countDocuments({ status: 'published', deletedAt: null }),
      Chapter.countDocuments({ status: 'published', deletedAt: null }),
    ]),
  ]);

  const [totalStudents, totalSolutions, totalChapters] = counts;

  // Compute live stats or fallback to manualStats if configured
  const stats = homepage?.manualStats?.isManual
    ? homepage.manualStats
    : {
        studentsCount: totalStudents,
        solutionsCount: totalSolutions,
        chaptersCount: totalChapters,
        isManual: false,
      };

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
        sections: homepage?.sections?.filter((s) => s.enabled) || [],
        stats,
        faqs: homepage?.faqs?.filter((f) => f.enabled) || [],
        testimonials: homepage?.testimonials?.filter((t) => t.enabled) || [],
      },
    },
  });
}
