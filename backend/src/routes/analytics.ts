import express, { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { recordPageView, recordWebVital } from '../controllers/analyticsController';

const router = Router();

const analyticsLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 90,
  message: { error: 'Analytics rate limit reached.' },
});

router.use(analyticsLimiter);
router.use(express.text({ type: 'text/plain', limit: '4kb' }));

router.post('/pageview', recordPageView);
router.post('/vitals', recordWebVital);

export default router;
