import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, AuthRequest } from '../middleware/auth';
import {
  getBookmarks,
  addBookmark,
  removeBookmark,
  getProgress,
  markProgress,
  unmarkProgress,
  getDashboard,
  updateProfile,
  recordRecentView,
  clearRecentViews,
  downloadExercisePdf,
  exportMyData,
  deleteMyAccount,
} from '../controllers/meController';

const router = Router();

const pdfDownloadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  keyGenerator: (req) => `pdf:${(req as AuthRequest).user?.userId || 'anon'}`,
  message: { error: 'PDF download rate limit reached. Please wait a minute.' },
});

router.use(authenticate);

router.get('/dashboard', getDashboard);
router.put('/profile', updateProfile);

router.post('/recent-views', recordRecentView);
router.delete('/recent-views', clearRecentViews);

router.get('/bookmarks', getBookmarks);
router.post('/bookmarks', addBookmark);
router.delete('/bookmarks', removeBookmark);

router.get('/progress', getProgress);
router.put('/progress', markProgress);
router.delete('/progress', unmarkProgress);

router.get('/exercises/:exerciseId/pdf', pdfDownloadLimiter, downloadExercisePdf);

router.get('/export', exportMyData);
router.delete('/account', deleteMyAccount);
router.post('/account/delete', deleteMyAccount);

export default router;
