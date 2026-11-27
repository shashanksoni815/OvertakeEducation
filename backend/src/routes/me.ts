import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getBookmarks,
  addBookmark,
  removeBookmark,
  getProgress,
  markProgress,
  unmarkProgress,
} from '../controllers/meController';

const router = Router();

router.use(authenticate);

router.get('/bookmarks', getBookmarks);
router.post('/bookmarks', addBookmark);
router.delete('/bookmarks', removeBookmark);

router.get('/progress', getProgress);
router.put('/progress', markProgress);
router.delete('/progress', unmarkProgress);

export default router;
