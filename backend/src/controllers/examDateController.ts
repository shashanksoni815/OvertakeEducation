import { Request, Response } from 'express';
import { z } from 'zod';
import { getStartOfIstDay } from '../constants/badges';
import { AuthRequest } from '../middleware/auth';
import { ExamDate } from '../models/ExamDate';
import { clearApiCache } from '../services/scheduler';
import { logAudit } from '../utils/auditLogger';

export async function getPublicExamDates(req: Request, res: Response): Promise<void> {
  const classLevelRaw = req.query.classLevel ? Number(req.query.classLevel) : undefined;
  const boardRaw = typeof req.query.board === 'string' ? req.query.board.trim().toLowerCase() : undefined;

  const filter: Record<string, unknown> = {
    enabled: true,
    examDate: { $gte: getStartOfIstDay() },
  };

  if (classLevelRaw && !Number.isNaN(classLevelRaw) && classLevelRaw >= 6 && classLevelRaw <= 12) {
    filter.classLevel = classLevelRaw;
  }

  if (boardRaw === 'cbse' || boardRaw === 'mp-board') {
    filter.$or = [{ board: null }, { board: { $exists: false } }, { board: boardRaw }];
  }

  const dates = await ExamDate.find(filter)
    .select('name examDate classLevel board notes')
    .sort({ examDate: 1 })
    .limit(10)
    .lean();

  res.set('Cache-Control', 'public, max-age=60');
  res.json({ data: dates });
}

export async function listAdminExamDates(_req: AuthRequest, res: Response): Promise<void> {
  const dates = await ExamDate.find().sort({ examDate: 1 }).lean();
  res.json({ data: dates });
}

const ExamDateSchema = z.object({
  name: z.string().trim().min(2, 'Exam name is required').max(120),
  examDate: z.string().min(4, 'Valid date is required'),
  classLevel: z.number().int().min(6).max(12),
  board: z.enum(['cbse', 'mp-board']).nullable().optional(),
  enabled: z.boolean().default(true),
  notes: z.string().max(240).optional(),
});

export async function saveAdminExamDate(req: AuthRequest, res: Response): Promise<void> {
  const id = req.params.id ? String(req.params.id) : undefined;
  const parsed = ExamDateSchema.parse(req.body);
  const parsedDate = new Date(parsed.examDate);

  if (Number.isNaN(parsedDate.getTime())) {
    res.status(400).json({ error: 'Invalid examDate format' });
    return;
  }

  const payload = {
    name: parsed.name,
    examDate: parsedDate,
    classLevel: parsed.classLevel,
    board: parsed.board ?? null,
    enabled: parsed.enabled,
    notes: parsed.notes?.trim() || undefined,
  };

  let exam;
  if (id) {
    exam = await ExamDate.findByIdAndUpdate(id, payload, { returnDocument: 'after' });
    if (!exam) {
      res.status(404).json({ error: 'Exam date not found' });
      return;
    }
    await logAudit(req, {
      action: 'exam_date.update',
      targetType: 'ExamDate',
      targetId: id,
      summary: `Updated exam date: ${payload.name}`,
    });
  } else {
    exam = await ExamDate.create(payload);
    await logAudit(req, {
      action: 'exam_date.create',
      targetType: 'ExamDate',
      targetId: String(exam._id),
      summary: `Created exam date: ${payload.name}`,
    });
  }

  clearApiCache();
  res.status(id ? 200 : 201).json({ data: exam });
}

export async function deleteAdminExamDate(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id || '');
  await ExamDate.findByIdAndDelete(id);
  clearApiCache();
  await logAudit(req, {
    action: 'exam_date.delete',
    targetType: 'ExamDate',
    targetId: id,
    summary: 'Deleted exam date',
  });
  res.json({ message: 'Exam date removed' });
}
