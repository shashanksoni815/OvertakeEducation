import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import jwt from 'jsonwebtoken';

const MAX_CONCURRENT_PDF_RENDERS = 2;
const RENDER_TIMEOUT_MS = 25000;
const PDF_CACHE_DIR = path.resolve(process.cwd(), '.cache', 'pdfs');

export interface PdfGenerationInput {
  exerciseId: string;
  updatedAtMs: number;
  classSlug: string;
  subjectSlug: string;
  chapterSlug: string;
  exerciseSlug: string;
  title: string;
  classLabel: string;
  subjectName: string;
  chapterTitle: string;
}

export type PdfRenderOverride = (input: PdfGenerationInput) => Promise<Buffer>;

let activeRenders = 0;
const waitQueue: Array<() => void> = [];
let customRenderer: PdfRenderOverride | null = null;

export function setPdfRenderOverrideForTests(fn: PdfRenderOverride | null): void {
  customRenderer = fn;
}

export function getPdfEngine(): 'chromium' | 'print' {
  const configured = (process.env.PDF_ENGINE || 'print').trim().toLowerCase();
  return configured === 'chromium' ? 'chromium' : 'print';
}

export function getActivePdfRenderCount(): number {
  return activeRenders;
}

export function getPdfCacheFilePath(exerciseId: string, updatedAtMs: number): string {
  const safeId = exerciseId.replace(/[^a-zA-Z0-9_-]/g, '');
  return path.join(PDF_CACHE_DIR, `${safeId}-${updatedAtMs}.pdf`);
}

export async function clearPdfCacheForExercise(exerciseId: string): Promise<void> {
  const safeId = exerciseId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!fs.existsSync(PDF_CACHE_DIR)) return;
  const files = await fsp.readdir(PDF_CACHE_DIR);
  await Promise.all(
    files
      .filter((f) => f.startsWith(`${safeId}-`) && f.endsWith('.pdf'))
      .map((f) => fsp.unlink(path.join(PDF_CACHE_DIR, f)).catch(() => {}))
  );
}

export function signPdfPrintToken(exerciseId: string): string {
  const secret =
    process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
  return jwt.sign({ purpose: 'pdf-print', exerciseId }, secret, { expiresIn: '90s' });
}

export function verifyPdfPrintToken(token: string, exerciseId?: string): boolean {
  try {
    const secret =
      process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
    const decoded = jwt.verify(token, secret) as { purpose?: string; exerciseId?: string };
    if (decoded.purpose !== 'pdf-print') return false;
    if (exerciseId && decoded.exerciseId !== exerciseId) return false;
    return true;
  } catch {
    return false;
  }
}

async function acquireConcurrencySlot(): Promise<void> {
  if (activeRenders < MAX_CONCURRENT_PDF_RENDERS) {
    activeRenders += 1;
    return;
  }
  await new Promise<void>((resolve) => {
    waitQueue.push(() => {
      activeRenders += 1;
      resolve();
    });
  });
}

function releaseConcurrencySlot(): void {
  activeRenders = Math.max(0, activeRenders - 1);
  const next = waitQueue.shift();
  if (next) next();
}

function findChromiumExecutable(): string | undefined {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const candidates = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function escapeHeaderText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function renderWithChromium(input: PdfGenerationInput): Promise<Buffer> {
  const { chromium } = await import('playwright-core');
  const executablePath = findChromiumExecutable();
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    const token = signPdfPrintToken(input.exerciseId);
    const baseUrl = (
      process.env.FRONTEND_URL ||
      process.env.SITE_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')
    ).replace(/\/+$/, '');
    const targetUrl = new URL(
      `/print/exercise/${input.classSlug}/${input.subjectSlug}/${input.chapterSlug}/${input.exerciseSlug}?pdfToken=${encodeURIComponent(token)}`,
      baseUrl
    ).toString();

    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: RENDER_TIMEOUT_MS });
    await page.waitForSelector('[data-pdf-ready="true"]', { timeout: RENDER_TIMEOUT_MS });

    const headerTemplate = `
      <div style="font-family: Arial, sans-serif; font-size: 9px; color: #475569; width: 100%; padding: 0 24px; display: flex; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px;">
        <span style="font-weight: 700; color: #4F46E5;">Overtake Education</span>
        <span>${escapeHeaderText(input.classLabel)} • ${escapeHeaderText(input.subjectName)} • ${escapeHeaderText(input.title)}</span>
      </div>`;

    const footerTemplate = `
      <div style="font-family: Arial, sans-serif; font-size: 8.5px; color: #64748b; width: 100%; padding: 0 24px; display: flex; justify-content: space-between; border-top: 1px solid #e2e8f0; padding-top: 4px;">
        <span>© Overtake Education • Free NCERT Solutions (${escapeHeaderText(input.chapterTitle)})</span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>`;

    const pdfBytes = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate,
      footerTemplate,
      margin: { top: '68px', bottom: '62px', left: '28px', right: '28px' },
    });

    return Buffer.from(pdfBytes);
  } finally {
    await browser.close();
  }
}

export async function generateOrGetCachedExercisePdf(
  input: PdfGenerationInput
): Promise<{ buffer: Buffer; cacheHit: boolean }> {
  const cachePath = getPdfCacheFilePath(input.exerciseId, input.updatedAtMs);
  if (fs.existsSync(cachePath)) {
    const buffer = await fsp.readFile(cachePath);
    return { buffer, cacheHit: true };
  }

  await acquireConcurrencySlot();
  try {
    // Double-check after waiting in queue
    if (fs.existsSync(cachePath)) {
      const buffer = await fsp.readFile(cachePath);
      return { buffer, cacheHit: true };
    }

    const renderer = customRenderer || renderWithChromium;
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('PDF generation timed out')), RENDER_TIMEOUT_MS);
    });

    const buffer = await Promise.race([renderer(input), timeoutPromise]);

    await clearPdfCacheForExercise(input.exerciseId);
    await fsp.mkdir(PDF_CACHE_DIR, { recursive: true });
    await fsp.writeFile(cachePath, buffer);

    return { buffer, cacheHit: false };
  } finally {
    releaseConcurrencySlot();
  }
}
