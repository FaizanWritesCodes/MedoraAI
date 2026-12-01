import connectToDatabase from '@/lib/db';
import AuditLog from '@/models/AuditLog';

interface AuditParams {
  userId?: any;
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
  req?: Request;
  details?: Record<string, any>;
}

export async function logAudit({ userId, action, req, details }: AuditParams) {
  try {
    await connectToDatabase();
    
    let ipAddress = '127.0.0.1';
    let userAgent = 'unknown';

    if (req) {
      ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
      userAgent = req.headers.get('user-agent') || 'unknown';
    }

    await AuditLog.create({
      userId,
      action,
      ipAddress,
      userAgent,
      details,
      timestamp: new Date(),
    });
  } catch (error) {
    // Fail-safe: Audit logging error should never crash the primary clinical flow
    console.warn('Audit logging failed non-fatally:', error);
  }
}
