import { Router } from 'express';
import {
  getSitemapIndex,
  getPagesSitemap,
  getClassSitemap,
  getRedirectsList,
  getHtmlSitemapTree,
} from '../controllers/seoController';

const router = Router();

router.get('/sitemap.xml', getSitemapIndex);
router.get('/sitemaps/pages.xml', getPagesSitemap);
router.get('/sitemaps/class-:level', getClassSitemap);
router.get('/redirects', getRedirectsList);
router.get('/sitemap-tree', getHtmlSitemapTree);

export default router;
