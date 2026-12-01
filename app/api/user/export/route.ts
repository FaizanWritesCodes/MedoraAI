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
  DoctorReport,
} from '@/models';

export async function GET(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const [profile, healthRecords, prescriptions, schedules, emergencyContacts, doctorReports] =
      await Promise.all([
        PatientProfile.findOne({ userId: session.userId }).lean(),
        HealthRecord.find({ userId: session.userId }).sort({ recordedAt: -1 }).lean(),
        Prescription.find({ userId: session.userId }).sort({ createdAt: -1 }).lean(),
        MedicationSchedule.find({ userId: session.userId }).lean(),
        EmergencyContact.find({ userId: session.userId }).lean(),
        DoctorReport.find({ userId: session.userId }).sort({ generatedAt: -1 }).lean(),
      ]);

    await logAudit({
      userId: session.userId,
      action: 'EXPORT_DATA',
      req,
      details: {
        recordCounts: {
          vitals: healthRecords.length,
          prescriptions: prescriptions.length,
          schedules: schedules.length,
          reports: doctorReports.length,
        },
      },
    });

    const exportBundle = {
      system: 'Medora Personal Healthcare Management System',
      exportedAt: new Date().toISOString(),
      patient: {
        name: session.name,
        email: session.email,
        profile,
      },
      healthHistory: {
        vitals: healthRecords,
        prescriptions,
        medicationSchedules: schedules,
        emergencyContacts,
        doctorReports,
      },
    };

    return new NextResponse(JSON.stringify(exportBundle, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="medora-health-export-${new Date().toISOString().split('T')[0]}.json"`,
      },
    });
  } catch (error) {
    console.error('Data Export Error:', error);
    return NextResponse.json({ error: 'Failed to export patient records.' }, { status: 500 });
  }
}
