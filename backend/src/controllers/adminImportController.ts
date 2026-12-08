import { Response } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import { AuthRequest } from '../middleware/auth';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { Solution } from '../models/Solution';
import { Subject } from '../models/Subject';
import { ClassLevel } from '../models/ClassLevel';
import { ContentBlockSchema } from '../types/blocks';
import { logAudit } from '../utils/auditLogger';
import { clearApiCache } from '../services/scheduler';

interface RowValidationError {
  row: number;
  field: string;
  message: string;
}

const ChapterRowSchema = z.object({
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
  chapterNumber: z.coerce.number().int().positive(),
  title: z.string().min(1),
  slug: z.string().min(1),
  summary: z.string().optional().default(''),
  keyPoints: z.union([z.array(z.string()), z.string()]).optional(),
  lectureVideoYoutubeId: z.string().optional(),
  lectureVideoTitle: z.string().optional(),
});

const SolutionRowSchema = z.object({
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
  chapterSlug: z.string().min(1),
  exerciseSlug: z.string().min(1),
  questionNumber: z.coerce.number().int().positive(),
  questionText: z.string().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional().default('medium'),
  marks: z.coerce.number().optional(),
  steps: z.string().optional(), // For CSV simple format
  blocks: z.array(ContentBlockSchema).optional(), // For JSON format
  finalAnswer: z.string().optional(),
});

export async function dryRunImport(req: AuthRequest, res: Response): Promise<void> {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'Please upload a CSV or JSON file to import' });
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    res.status(400).json({ error: 'File size exceeds maximum allowed limit of 2 MB' });
    return;
  }

  const { type } = req.body as { type: 'chapters' | 'solutions' };
  if (!type || !['chapters', 'solutions'].includes(type)) {
    res.status(400).json({ error: 'Import type must be "chapters" or "solutions"' });
    return;
  }

  let items: any[] = [];
  const textContent = file.buffer.toString('utf-8');

  try {
    if (file.mimetype.includes('json') || file.originalname.endsWith('.json')) {
      const parsed = JSON.parse(textContent);
      items = Array.isArray(parsed) ? parsed : [parsed];
    } else {
      // Simple CSV parser
      items = parseSimpleCsv(textContent);
    }
  } catch (err: any) {
    res.status(400).json({ error: `Failed to parse file: ${err.message}` });
    return;
  }

  if (items.length > 1000) {
    res.status(400).json({ error: 'Exceeded maximum limit of 1000 rows per import file' });
    return;
  }

  const errors: RowValidationError[] = [];
  let validCount = 0;

  if (type === 'chapters') {
    for (let i = 0; i < items.length; i++) {
      const rowNum = i + 1;
      const res = ChapterRowSchema.safeParse(items[i]);
      if (!res.success) {
        for (const issue of res.error.issues) {
          errors.push({
            row: rowNum,
            field: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        validCount++;
      }
    }
  } else {
    for (let i = 0; i < items.length; i++) {
      const rowNum = i + 1;
      const row = items[i];

      // If CSV steps given but no blocks, auto-convert steps to markdown text block and finalAnswer block
      if (!row.blocks && (row.steps || row.finalAnswer)) {
        row.blocks = [];
        if (row.steps) {
          row.blocks.push({ type: 'text', markdown: row.steps });
        }
        if (row.finalAnswer) {
          row.blocks.push({ type: 'finalAnswer', markdown: row.finalAnswer });
        }
      }

      const res = SolutionRowSchema.safeParse(row);
      if (!res.success) {
        for (const issue of res.error.issues) {
          errors.push({
            row: rowNum,
            field: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        validCount++;
      }
    }
  }

  res.json({
    data: {
      totalRows: items.length,
      validCount,
      errorsCount: errors.length,
      errors,
      canImport: errors.length === 0 && validCount > 0,
      previewSample: items.slice(0, 5),
    },
  });
}

export async function confirmImport(req: AuthRequest, res: Response): Promise<void> {
  const { type, items } = req.body as { type: 'chapters' | 'solutions'; items: any[] };

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'No validated items provided for import' });
    return;
  }

  if (items.length > 1000) {
    res.status(400).json({ error: 'Import batch exceeds 1000 items' });
    return;
  }

  let importedCount = 0;

  if (type === 'chapters') {
    for (const item of items) {
      const [classDoc, subjectDoc] = await Promise.all([
        ClassLevel.findOne({ slug: item.classSlug }),
        Subject.findOne({ classSlug: item.classSlug, slug: item.subjectSlug }),
      ]);

      if (!classDoc || !subjectDoc) continue;

      const keyPoints = Array.isArray(item.keyPoints)
        ? item.keyPoints
        : typeof item.keyPoints === 'string'
        ? item.keyPoints.split(';').map((s: string) => s.trim()).filter(Boolean)
        : [];

      await Chapter.findOneAndUpdate(
        { classSlug: item.classSlug, subjectSlug: item.subjectSlug, slug: item.slug },
        {
          title: item.title,
          chapterNumber: Number(item.chapterNumber),
          classLevelId: classDoc._id,
          subjectId: subjectDoc._id,
          summary: item.summary || '',
          keyPoints,
          lectureVideo: item.lectureVideoYoutubeId
            ? { youtubeId: item.lectureVideoYoutubeId, title: item.lectureVideoTitle || item.title }
            : undefined,
          status: 'draft',
          version: 1,
          deletedAt: null,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      importedCount++;
    }
  } else {
    for (const item of items) {
      const exercise = await Exercise.findOne({
        classSlug: item.classSlug,
        subjectSlug: item.subjectSlug,
        chapterSlug: item.chapterSlug,
        slug: item.exerciseSlug,
      });

      if (!exercise) continue;

      let blocks = item.blocks;
      if (!blocks && (item.steps || item.finalAnswer)) {
        blocks = [];
        if (item.steps) blocks.push({ type: 'text', markdown: item.steps });
        if (item.finalAnswer) blocks.push({ type: 'finalAnswer', markdown: item.finalAnswer });
      }

      await Solution.findOneAndUpdate(
        { exerciseId: exercise._id, questionNumber: Number(item.questionNumber) },
        {
          questionText: item.questionText,
          blocks: blocks || [],
          difficulty: item.difficulty || 'medium',
          marks: item.marks ? Number(item.marks) : undefined,
          status: 'draft',
          version: 1,
          deletedAt: null,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      importedCount++;
    }
  }

  clearApiCache();

  await logAudit(req, {
    action: `import.${type}`,
    targetType: type === 'chapters' ? 'Chapter' : 'Solution',
    summary: `Bulk imported ${importedCount} ${type} as draft`,
  });

  res.json({
    data: { importedCount },
    message: `Successfully imported ${importedCount} items as draft.`,
  });
}

export function getImportTemplates(_req: AuthRequest, res: Response): void {
  const templates = {
    chaptersCsvHeader: 'classSlug,subjectSlug,chapterNumber,title,slug,summary,keyPoints,lectureVideoYoutubeId,lectureVideoTitle',
    chaptersCsvSample: 'class-10,maths,2,Polynomials,chapter-2-polynomials,"Comprehensive polynomials study","Geometrical meaning of zeroes;Relationship between zeroes and coefficients",dQw4w9WgXcQ,Polynomials Lecture',
    solutionsCsvHeader: 'classSlug,subjectSlug,chapterSlug,exerciseSlug,questionNumber,questionText,difficulty,marks,steps,finalAnswer',
    solutionsCsvSample: 'class-10,maths,chapter-1-real-numbers,exercise-1-1,3,"An army contingent of 616 members is to march behind an army band...",medium,3,"Find HCF of 616 and 32 using Euclid algorithm: $616 = 32 \\times 19 + 8$, then $32 = 8 \\times 4 + 0$.","$8$ columns"',
    solutionsJsonSample: [
      {
        classSlug: 'class-10',
        subjectSlug: 'maths',
        chapterSlug: 'chapter-1-real-numbers',
        exerciseSlug: 'exercise-1-1',
        questionNumber: 4,
        questionText: 'Use Euclid division lemma to show that the square of any positive integer is either of the form 3m or 3m + 1.',
        difficulty: 'medium',
        marks: 3,
        blocks: [
          {
            type: 'text',
            markdown: 'Let $a$ be any positive integer and $b = 3$. By Euclid division lemma, $a = 3q + r$ where $0 \\le r < 3$.',
          },
          {
            type: 'math',
            latex: 'a^2 = (3q)^2 = 9q^2 = 3(3q^2) = 3m',
          },
          {
            type: 'finalAnswer',
            markdown: 'Hence, the square of any positive integer is of the form $3m$ or $3m + 1$.',
          },
        ],
      },
    ],
  };

  res.json({ data: templates });
}

function parseSimpleCsv(csvText: string): any[] {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows: any[] = [];

  for (let i = 1; i < lines.length; i++) {
    // Basic regex-based CSV splitter respecting quotes
    const rowValues = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(',');
    const obj: Record<string, any> = {};
    for (let j = 0; j < headers.length; j++) {
      let val = rowValues[j] ? rowValues[j].trim() : '';
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.substring(1, val.length - 1);
      }
      obj[headers[j]] = val;
    }
    rows.push(obj);
  }

  return rows;
}
