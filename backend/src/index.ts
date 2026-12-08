import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { connectDB } from './config/db';
import apiRouter from './routes/api';
import authRouter from './routes/auth';
import contentRouter from './routes/content';
import meRouter from './routes/me';
import adminRouter from './routes/admin';
import seoRouter from './routes/seo';
import { submitContact, subscribeNewsletter } from './controllers/publicInteractionController';
import { startScheduler } from './services/scheduler';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 5000;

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

app.post('/api/contact', interactionLimiter, submitContact);
app.post('/api/newsletter', interactionLimiter, subscribeNewsletter);

app.get('/', (_req: Request, res: Response) => {
  res.json({
    message: 'Welcome to the Overtake Education API',
    endpoints: {
      health: '/api/health',
      message: '/api/message',
      content: '/api/content',
      auth: '/api/auth',
      me: '/api/me',
      admin: '/api/admin',
    },
  });
});

// Central error handler
app.use(errorHandler);

// Start Server & Scheduler
if (process.env.NODE_ENV !== 'test') {
  startScheduler();
  app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
    console.log(`📡 Health check available at http://localhost:${PORT}/api/health`);
  });
}

export default app;
