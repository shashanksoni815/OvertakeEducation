import { Schema, model, Document, Types } from 'mongoose';

export interface IAuditLog extends Document {
  actor: {
    userId: Types.ObjectId;
    name: string;
    email: string;
    role: string;
  };
  action: string;
  targetType: string;
  targetId?: string;
  summary: string;
  details?: Record<string, unknown>;
  ip?: string;
  timestamp: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    actor: {
      userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
      name: { type: String, required: true },
      email: { type: String, required: true },
      role: { type: String, required: true },
    },
    action: { type: String, required: true, index: true },
    targetType: { type: String, required: true, index: true },
    targetId: { type: String },
    summary: { type: String, required: true },
    details: { type: Schema.Types.Mixed },
    ip: { type: String },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

auditLogSchema.index({ 'actor.userId': 1, timestamp: -1 });

export const AuditLog = model<IAuditLog>('AuditLog', auditLogSchema);
