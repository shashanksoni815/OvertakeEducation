import { Router, Request, Response } from 'express';

const router = Router();

router.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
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
