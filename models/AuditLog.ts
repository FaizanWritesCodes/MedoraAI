import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAuditLog extends Document {
  userId?: Types.ObjectId;
  action:
    | 'LOGIN'
    | 'LOGOUT'
    | 'EXPORT_DATA'
    | 'PURGE_DATA'
    | 'TRIGGER_SOS'
    | 'CREATE_VITAL'
    | 'UPDATE_MEDICATION'
    | 'VIEW_RECORD'
    | 'MEDICINE_SCAN'
    | 'MEDICINE_CONFIRM'
    | 'PRESCRIPTION_DIGITIZE'
    | 'RISK_ANALYSIS';
  ipAddress?: string;
  userAgent?: string;
  details?: Record<string, any>;
  timestamp: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    action: { type: String, required: true, index: true },
    ipAddress: { type: String },
    userAgent: { type: String },
    details: { type: Schema.Types.Mixed },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

AuditLogSchema.index({ userId: 1, timestamp: -1 });

export default mongoose.models.AuditLog || mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
