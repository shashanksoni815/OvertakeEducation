import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import {
  requireAdminAuth,
  requireRole,
  adminCsrfProtection,
  adminNoIndex,
} from '../middleware/adminAuth';
import {
  getAdminTree,
  reorderItems,
  changeItemStatus,
  getAdminSolutions,
  getAdminSolutionById,
  saveAdminSolution,
  restoreSolutionRevision,
  deleteAdminSolution,
  saveAdminChapter,
  saveAdminExercise,
  getAdminPreview,
} from '../controllers/adminContentController';
import {
  uploadMedia,
  listMedia,
  updateMediaAlt,
  deleteMedia,
} from '../controllers/adminMediaController';
import {
  dryRunImport,
  confirmImport,
  getImportTemplates,
} from '../controllers/adminImportController';
import {
  listUsers,
  updateUserRole,
  toggleUserActive,
  forceRevokeTokens,
} from '../controllers/adminUsersController';
import {
  getDashboardStats,
  getSiteSettings,
  updateSiteSettings,
  listBanners,
  saveBanner,
  deleteBanner,
  getHomepageConfig,
  updateHomepageConfig,
  listContactMessages,
  updateMessageStatus,
  deleteContactMessage,
  listSubscribers,
  exportSubscribersCsv,
  listAuditLogs,
  handleClearCache,
} from '../controllers/adminSiteController';
import { handleClearCache as clearCacheAlias } from '../controllers/adminSiteController';
import { regenerateSitemaps } from '../controllers/seoController';
import { runSchedulerNow } from '../controllers/cronController';
import {
  listAdminQuizQuestions,
  saveAdminQuizQuestion,
  changeAdminQuizStatus,
  deleteAdminQuizQuestion,
} from '../controllers/quizController';
import {
  listAdminExamDates,
  saveAdminExamDate,
  deleteAdminExamDate,
} from '../controllers/examDateController';

const router = Router();

// Multer memory storage (5 MB limit)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Admin rate limiter (relaxed for admin workflows, but guards against floods)
const adminLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 180,
  message: { error: 'Too many admin requests, please slow down.' },
});

// Media upload rate limiter
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  message: { error: 'Too many upload requests, please wait a moment.' },
});

// Apply global admin middleware to all /api/admin/* endpoints
router.use(adminLimiter);
router.use(adminNoIndex);
router.use(requireAdminAuth);
router.use(adminCsrfProtection);

// Dashboard
router.get('/dashboard', requireRole(['editor', 'admin', 'superadmin']), getDashboardStats);

// Content Tree, Reorder & Status
router.get('/tree', requireRole(['editor', 'admin', 'superadmin']), getAdminTree);
router.put('/reorder', requireRole(['editor', 'admin', 'superadmin']), reorderItems);
router.put('/status', requireRole(['editor', 'admin', 'superadmin']), changeItemStatus);

// Solutions
router.get('/solutions', requireRole(['editor', 'admin', 'superadmin']), getAdminSolutions);
router.get('/solutions/:id', requireRole(['editor', 'admin', 'superadmin']), getAdminSolutionById);
router.post('/solutions', requireRole(['editor', 'admin', 'superadmin']), saveAdminSolution);
router.put('/solutions/:id', requireRole(['editor', 'admin', 'superadmin']), saveAdminSolution);
router.post('/solutions/:id/revisions/:revisionId/restore', requireRole(['admin', 'superadmin']), restoreSolutionRevision);
router.delete('/solutions/:id', requireRole(['admin', 'superadmin']), deleteAdminSolution);

// Chapters & Exercises
router.post('/chapters', requireRole(['editor', 'admin', 'superadmin']), saveAdminChapter);
router.put('/chapters/:id', requireRole(['editor', 'admin', 'superadmin']), saveAdminChapter);
router.post('/exercises', requireRole(['editor', 'admin', 'superadmin']), saveAdminExercise);
router.put('/exercises/:id', requireRole(['editor', 'admin', 'superadmin']), saveAdminExercise);

// Preview
router.get(
  '/preview/:classSlug/:subjectSlug/:chapterSlug/:exerciseSlug?',
  requireRole(['editor', 'admin', 'superadmin']),
  getAdminPreview
);

// Media
router.post('/media', requireRole(['editor', 'admin', 'superadmin']), uploadLimiter, upload.single('file'), uploadMedia);
router.get('/media', requireRole(['editor', 'admin', 'superadmin']), listMedia);
router.put('/media/:id/alt', requireRole(['editor', 'admin', 'superadmin']), updateMediaAlt);
router.delete('/media/:id', requireRole(['admin', 'superadmin']), deleteMedia);

// Import (Admin+)
router.get('/import/templates', requireRole(['admin', 'superadmin']), getImportTemplates);
router.post('/import/dry-run', requireRole(['admin', 'superadmin']), upload.single('file'), dryRunImport);
router.post('/import/confirm', requireRole(['admin', 'superadmin']), confirmImport);

// Users (Admin+ / Superadmin)
router.get('/users', requireRole(['admin', 'superadmin']), listUsers);
router.put('/users/:id/role', requireRole(['admin', 'superadmin']), updateUserRole);
router.put('/users/:id/active', requireRole(['admin', 'superadmin']), toggleUserActive);
router.post('/users/:id/revoke', requireRole(['admin', 'superadmin']), forceRevokeTokens);

// Site Settings, Banners & Homepage (Admin+)
router.get('/settings', requireRole(['admin', 'superadmin']), getSiteSettings);
router.put('/settings', requireRole(['admin', 'superadmin']), updateSiteSettings);

router.get('/banners', requireRole(['admin', 'superadmin']), listBanners);
router.post('/banners', requireRole(['admin', 'superadmin']), saveBanner);
router.put('/banners/:id', requireRole(['admin', 'superadmin']), saveBanner);
router.delete('/banners/:id', requireRole(['admin', 'superadmin']), deleteBanner);

router.get('/homepage', requireRole(['admin', 'superadmin']), getHomepageConfig);
router.put('/homepage', requireRole(['admin', 'superadmin']), updateHomepageConfig);

// Messages & Subscribers (Admin+)
router.get('/messages', requireRole(['admin', 'superadmin']), listContactMessages);
router.put('/messages/:id/status', requireRole(['admin', 'superadmin']), updateMessageStatus);
router.delete('/messages/:id', requireRole(['admin', 'superadmin']), deleteContactMessage);

router.get('/subscribers', requireRole(['admin', 'superadmin']), listSubscribers);
router.get('/subscribers/export', requireRole(['admin', 'superadmin']), exportSubscribersCsv);

// Audit Logs (Superadmin for all, Admin for view)
router.get('/audit', requireRole(['admin', 'superadmin']), listAuditLogs);

// Cache & Sitemap
router.post('/cache/clear', requireRole(['admin', 'superadmin']), handleClearCache);
router.post('/clear-cache', requireRole(['admin', 'superadmin']), clearCacheAlias);
router.post('/sitemap/regenerate', requireRole(['admin', 'superadmin']), regenerateSitemaps);
router.post('/scheduler/run', requireRole(['admin', 'superadmin']), runSchedulerNow);

// Quiz Question Bank (Phase 6)
router.get('/quiz-questions', requireRole(['editor', 'admin', 'superadmin']), listAdminQuizQuestions);
router.post('/quiz-questions', requireRole(['editor', 'admin', 'superadmin']), saveAdminQuizQuestion);
router.put('/quiz-questions/:id', requireRole(['editor', 'admin', 'superadmin']), saveAdminQuizQuestion);
router.put('/quiz-questions/:id/status', requireRole(['editor', 'admin', 'superadmin']), changeAdminQuizStatus);
router.delete('/quiz-questions/:id', requireRole(['admin', 'superadmin']), deleteAdminQuizQuestion);

// Exam Dates Countdown (Phase 6)
router.get('/exam-dates', requireRole(['admin', 'superadmin']), listAdminExamDates);
router.post('/exam-dates', requireRole(['admin', 'superadmin']), saveAdminExamDate);
router.put('/exam-dates/:id', requireRole(['admin', 'superadmin']), saveAdminExamDate);
router.delete('/exam-dates/:id', requireRole(['admin', 'superadmin']), deleteAdminExamDate);

export default router;
