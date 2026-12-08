import { AuthRequest } from '../middleware/auth';
import { AuditLog } from '../models/AuditLog';
import { Types } from 'mongoose';

export interface AuditParams {
  action: string;
  targetType: string;
  targetId?: string;
  summary: string;
  details?: Record<string, unknown>;
}

export async function logAudit(req: AuthRequest, params: AuditParams): Promise<void> {
  try {
    if (!req.user) return;

    await AuditLog.create({
      actor: {
        userId: new Types.ObjectId(req.user.userId),
        name: (req.user as any).name || req.user.email,
        email: req.user.email,
        role: req.user.role,
      },
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      summary: params.summary,
      details: params.details,
      ip: req.ip || req.socket.remoteAddress,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}
