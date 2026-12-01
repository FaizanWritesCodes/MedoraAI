import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import { logAudit } from '@/lib/audit';
import {
  PatientProfile,
  HealthRecord,
  Prescription,
  MedicationSchedule,
  EmergencyContact,
  EmergencyAlert,
  DoctorReport,
} from '@/models';

export async function POST(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { confirmation } = await req.json();
    if (confirmation !== 'DELETE_MY_HEALTH_DATA') {
      return NextResponse.json(
        { error: 'Confirmation string mismatch. Please send "DELETE_MY_HEALTH_DATA".' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const [vitalsDel, presDel, schedDel, contactDel, alertDel, repDel] = await Promise.all([
      HealthRecord.deleteMany({ userId: session.userId }),
      Prescription.deleteMany({ userId: session.userId }),
      MedicationSchedule.deleteMany({ userId: session.userId }),
      EmergencyContact.deleteMany({ userId: session.userId }),
      EmergencyAlert.deleteMany({ userId: session.userId }),
      DoctorReport.deleteMany({ userId: session.userId }),
      PatientProfile.deleteOne({ userId: session.userId }),
    ]);

    await logAudit({
      userId: session.userId,
      action: 'PURGE_DATA',
      req,
      details: {
        purgedVitals: vitalsDel.deletedCount,
        purgedPrescriptions: presDel.deletedCount,
        purgedSchedules: schedDel.deletedCount,
        purgedContacts: contactDel.deletedCount,
        purgedAlerts: alertDel.deletedCount,
        purgedReports: repDel.deletedCount,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'All personal health records have been permanently purged.',
    });
  } catch (error) {
    console.error('Data Purge Error:', error);
    return NextResponse.json({ error: 'Failed to purge patient records.' }, { status: 500 });
  }
}
