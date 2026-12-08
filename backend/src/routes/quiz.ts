import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { optionalAuthenticate } from '../middleware/auth';
import {
  checkQuizAnswer,
  getChapterQuickQuiz,
  getDailyQuestion,
  submitChapterQuickQuiz,
} from '../controllers/quizController';

const router = Router();

const quizCheckLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: 'Too many quiz submissions, please wait a moment.' },
});

router.get('/daily', optionalAuthenticate, getDailyQuestion);
router.post('/check', optionalAuthenticate, quizCheckLimiter, checkQuizAnswer);
router.get('/chapter/:classSlug/:subjectSlug/:chapterSlug', getChapterQuickQuiz);
router.post(
  '/chapter/:classSlug/:subjectSlug/:chapterSlug/submit',
  optionalAuthenticate,
  quizCheckLimiter,
  submitChapterQuickQuiz
);

export default router;
