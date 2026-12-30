import './utils/asyncErrors';
import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import path from 'node:path';
import { connectDB } from './config/db';
import apiRouter from './routes/api';
import authRouter from './routes/auth';
import contentRouter from './routes/content';
import meRouter from './routes/me';
import adminRouter from './routes/admin';
import seoRouter from './routes/seo';
import quizRouter from './routes/quiz';
import analyticsRouter from './routes/analytics';
import {
  confirmNewsletter,
  submitContact,
  subscribeNewsletter,
  unsubscribeNewsletter,
} from './controllers/publicInteractionController';
import { startScheduler, stopScheduler, runScheduledPublishingIfDue } from './services/scheduler';
import { runScheduledTasksCron } from './controllers/cronController';
import { errorHandler } from './middleware/errorHandler';
import { logger, requestLoggerMiddleware } from './utils/logger';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 5000;

function parseTrustProxy(val?: string): boolean | number | string {
  if (val === 'false') return false;
  if (!val || val === 'true') return 1; // Default 1 hop for SSR /api proxy in dev & TLS reverse proxy in prod
  const asNum = Number(val);
  if (!Number.isNaN(asNum)) return asNum;
  return val;
}

app.set('trust proxy', parseTrustProxy(process.env.TRUST_PROXY));

// Ensure MongoDB connection on serverless cold starts
if (process.env.NODE_ENV !== 'test') {
  void connectDB();
  app.use(async (_req, _res, next) => {
    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }
    next();
  });
}

// Security and utility middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
const allowedOrigins = new Set(
  [
    process.env.CLIENT_URL,
    process.env.SITE_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    'http://localhost:3000',
  ]
    .filter((v): v is string => Boolean(v))
    .map((u) => u.replace(/\/+$/, ''))
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) {
        callback(null, true);
        return;
      }
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(requestLoggerMiddleware);

// Public interaction rate limiters
const interactionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Too many requests, please try again in a minute.' },
});

// Serverless runtimes have no long-lived cron process: publish due scheduled content on
// incoming public reads (throttled to once a minute per instance). Vercel Cron is the daily backstop.
if (process.env.VERCEL) {
  app.use('/api', async (req, _res, next) => {
    if (req.method === 'GET' && mongoose.connection.readyState === 1) {
      await runScheduledPublishingIfDue();
    }
    next();
  });
}

app.get('/api/cron/scheduled-tasks', runScheduledTasksCron);

// Local-disk media fallback (used only when Cloudinary credentials are absent).
// Files are written by LocalDiskProvider to ../frontend/public/uploads.
app.use(
  '/uploads',
  express.static(path.resolve(process.cwd(), '../frontend/public/uploads'), {
    maxAge: '7d',
    fallthrough: false,
  })
);

// Routes
app.use('/api', apiRouter);
app.use('/api/auth', authRouter);
app.use('/api/content', contentRouter);
app.use('/api/me', meRouter);
app.use('/api/admin', adminRouter);
app.use('/api/seo', seoRouter);
app.use('/api/quiz', quizRouter);
app.use('/api/analytics', analyticsRouter);

app.post('/api/contact', interactionLimiter, submitContact);
app.post('/api/newsletter', interactionLimiter, subscribeNewsletter);
app.get('/api/newsletter/confirm', confirmNewsletter);
app.post('/api/newsletter/confirm', confirmNewsletter);
app.get('/api/newsletter/unsubscribe', unsubscribeNewsletter);
app.post('/api/newsletter/unsubscribe', unsubscribeNewsletter);

app.get('/', (_req: Request, res: Response) => {
  res.json({
    message: 'Welcome to the Overtake Education API',
    endpoints: {
      health: '/api/health',
      ready: '/api/ready',
      content: '/api/content',
      auth: '/api/auth',
      me: '/api/me',
      quiz: '/api/quiz',
      analytics: '/api/analytics',
      admin: '/api/admin',
    },
  });
});

// Central error handler
app.use(errorHandler);

// Start Server, Scheduler & Graceful Shutdown (skipped under Vercel serverless runtime)
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  startScheduler();
  const server = app.listen(PORT, () => {
    logger.info({ port: PORT }, 'Overtake Education API server listening');
  });

  const gracefulShutdown = async (signal: string) => {
    logger.info({ signal }, 'Graceful shutdown initiated');
    stopScheduler();
    server.close(async () => {
      try {
        await mongoose.connection.close();
        logger.info('MongoDB connection closed cleanly');
        process.exit(0);
      } catch (err) {
        logger.error({ err: String(err) }, 'Error closing MongoDB during shutdown');
        process.exit(1);
      }
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => {
    void gracefulShutdown('SIGTERM');
  });
  process.on('SIGINT', () => {
    void gracefulShutdown('SIGINT');
  });
}

export default app;
