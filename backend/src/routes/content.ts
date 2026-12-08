import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  getBoards,
  getClasses,
  getClassDetail,
  getSubjectDetail,
  getChapterDetail,
  getExerciseDetail,
  getPrintExerciseDetail,
  getPopularChapters,
  searchContent,
} from '../controllers/contentController';
import { getPublicExamDates } from '../controllers/examDateController';
import { getPublicSiteConfig } from '../controllers/publicInteractionController';

const router = Router();

const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: { error: 'Too many search requests, please slow down.' },
});

router.get('/site', getPublicSiteConfig);
router.get('/exam-dates', getPublicExamDates);
router.get('/boards', getBoards);
router.get('/classes', getClasses);
router.get('/classes/:classSlug', getClassDetail);
router.get('/classes/:classSlug/subjects/:subjectSlug', getSubjectDetail);
router.get('/classes/:classSlug/subjects/:subjectSlug/chapters/:chapterSlug', getChapterDetail);
router.get('/classes/:classSlug/subjects/:subjectSlug/chapters/:chapterSlug/exercises/:exerciseSlug', getExerciseDetail);
router.get('/print-exercise/:classSlug/:subjectSlug/:chapterSlug/:exerciseSlug', getPrintExerciseDetail);
router.get('/popular', getPopularChapters);
router.get('/search', searchLimiter, searchContent);

export default router;
