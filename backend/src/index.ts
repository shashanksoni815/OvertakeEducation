import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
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
import { startScheduler, stopScheduler } from './services/scheduler';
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

// Connect to MongoDB
connectDB();

// Security and utility middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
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

// Start Server, Scheduler & Graceful Shutdown
if (process.env.NODE_ENV !== 'test') {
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
