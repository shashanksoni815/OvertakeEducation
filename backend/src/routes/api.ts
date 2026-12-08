import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

router.get('/ready', async (_req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      res.status(503).json({ status: 'not_ready', db: 'disconnected' });
      return;
    }
    await mongoose.connection.db.admin().ping();
    res.status(200).json({ status: 'ready', db: 'connected' });
  } catch {
    res.status(503).json({ status: 'not_ready', db: 'error' });
  }
});

router.get('/message', (req: Request, res: Response) => {
  res.status(200).json({
    message: 'Hello from Node.js Express backend with TypeScript (tsx)!',
    data: {
      platform: 'Overtake Education',
      version: '1.0.0',
    },
  });
});

export default router;
