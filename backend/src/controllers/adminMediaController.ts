import { Response } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import { AuthRequest } from '../middleware/auth';
import { Media } from '../models/Media';
import { Solution } from '../models/Solution';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { getStorageProvider } from '../services/storage/storageProvider';
import { inspectFileMagicBytes, sanitizeSvg } from '../utils/fileSecurity';
import { logAudit } from '../utils/auditLogger';

export async function uploadMedia(req: AuthRequest, res: Response): Promise<void> {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'No media file provided' });
    return;
  }

  // 1. File size check: 5 MB limit
  if (file.size > 5 * 1024 * 1024) {
    res.status(400).json({ error: 'File size exceeds maximum allowed limit of 5 MB' });
    return;
  }

  // 2. Magic-byte verification
  const magicResult = inspectFileMagicBytes(file.buffer);
  if (!magicResult.valid) {
    res.status(400).json({
      error: 'Invalid file type: Only verified image files (PNG, JPEG, WebP, GIF, SVG) are permitted.',
    });
    return;
  }

  let uploadBuffer = file.buffer;
  // 3. SVG sanitization
  if (magicResult.format === 'svg') {
    try {
      const sanitizedText = sanitizeSvg(file.buffer.toString('utf-8'));
      uploadBuffer = Buffer.from(sanitizedText, 'utf-8');
    } catch (err: any) {
      res.status(400).json({ error: `SVG security sanitization failed: ${err.message}` });
      return;
    }
  }

  // 4. Folder determination
  const { folder, defaultAlt } = req.body as { folder?: string; defaultAlt?: string };
  const uploadFolder = folder && folder.trim() ? folder.trim() : 'overtake-education/general';
  const altText = defaultAlt && defaultAlt.trim() ? defaultAlt.trim() : file.originalname.replace(/\.[^/.]+$/, '');

  try {
    const storageProvider = getStorageProvider();
    const result = await storageProvider.upload(uploadBuffer, magicResult.mimeType, {
      folder: uploadFolder,
      originalName: file.originalname,
      alt: altText,
    });

    const mediaDoc = await Media.create({
      publicId: result.publicId,
      secureUrl: result.secureUrl,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
      originalName: file.originalname,
      defaultAlt: altText,
      folder: uploadFolder,
      uploadedBy: new Types.ObjectId(req.user?.userId),
    });

    await logAudit(req, {
      action: 'media.upload',
      targetType: 'Media',
      targetId: mediaDoc._id.toString(),
      summary: `Uploaded image ${file.originalname} (${result.format}, ${(result.bytes / 1024).toFixed(1)} KB)`,
    });

    res.status(201).json({
      data: mediaDoc,
      message: 'Media uploaded successfully',
    });
  } catch (err: any) {
    console.error('Media upload error:', err);
    res.status(500).json({ error: err.message || 'Failed to upload media to storage provider' });
  }
}

export async function listMedia(req: AuthRequest, res: Response): Promise<void> {
  const { search, format, folder, page = '1', limit = '24' } = req.query as {
    search?: string;
    format?: string;
    folder?: string;
    page?: string;
    limit?: string;
  };

  const filter: any = { deletedAt: null };
  if (search) {
    filter.$or = [
      { originalName: { $regex: search, $options: 'i' } },
      { defaultAlt: { $regex: search, $options: 'i' } },
    ];
  }
  if (format) filter.format = format.toLowerCase();
  if (folder) filter.folder = { $regex: folder, $options: 'i' };

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Media.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('uploadedBy', 'name email role')
      .lean(),
    Media.countDocuments(filter),
  ]);

  res.json({
    data: items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
}

const UpdateAltSchema = z.object({
  defaultAlt: z.string().min(1, 'Alt text is required'),
});

export async function updateMediaAlt(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id);
  const { defaultAlt } = UpdateAltSchema.parse(req.body);

  const media = await Media.findOne({ _id: id, deletedAt: null });
  if (!media) {
    res.status(404).json({ error: 'Media file not found' });
    return;
  }

  media.defaultAlt = defaultAlt;
  await media.save();

  await logAudit(req, {
    action: 'media.update_alt',
    targetType: 'Media',
    targetId: id,
    summary: `Updated default alt text for ${media.originalName}`,
  });

  res.json({ data: media, message: 'Alt text updated successfully' });
}

export async function deleteMedia(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id);

  const media = await Media.findOne({ _id: id, deletedAt: null });
  if (!media) {
    res.status(404).json({ error: 'Media file not found' });
    return;
  }

  // Check if media is currently referenced in any Solution, Chapter or Exercise
  const urlPattern = media.secureUrl;
  const [solutionRefs, chapterRefs, exerciseRefs] = await Promise.all([
    Solution.find({
      deletedAt: null,
      'blocks.src': urlPattern,
    })
      .select('questionNumber exerciseId')
      .limit(5)
      .lean(),
    Chapter.find({
      deletedAt: null,
      summary: { $regex: urlPattern, $options: 'i' },
    })
      .select('title chapterNumber classSlug subjectSlug')
      .limit(5)
      .lean(),
    Exercise.find({
      deletedAt: null,
      title: { $regex: urlPattern, $options: 'i' },
    })
      .select('title exerciseNumber')
      .limit(5)
      .lean(),
  ]);

  const totalRefs = solutionRefs.length + chapterRefs.length + exerciseRefs.length;
  if (totalRefs > 0) {
    const references = [
      ...solutionRefs.map((s) => `Solution Q${s.questionNumber}`),
      ...chapterRefs.map((c) => `Chapter ${c.chapterNumber}: ${c.title}`),
      ...exerciseRefs.map((e) => `Exercise ${e.exerciseNumber}`),
    ];
    res.status(400).json({
      error: `Cannot delete media: File is in active use across ${totalRefs} item(s). Remove references first.`,
      references,
    });
    return;
  }

  // Delete from storage provider (Cloudinary or local disk)
  const storageProvider = getStorageProvider();
  await storageProvider.delete(media.publicId);

  // Remove DB record
  await Media.deleteOne({ _id: id });

  await logAudit(req, {
    action: 'media.delete',
    targetType: 'Media',
    targetId: id,
    summary: `Permanently deleted media file ${media.originalName}`,
  });

  res.json({ message: 'Media permanently deleted from storage and catalog' });
}
