import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import { logAudit } from '@/lib/audit';
import { buildStructuredHealthPdf } from '@/lib/pdf-export';
import {
  PatientProfile,
  HealthRecord,
  Prescription,
  MedicationSchedule,
  EmergencyContact,
  DoctorReport,
} from '@/models';
import mongoose from 'mongoose';

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const format = req.nextUrl.searchParams.get('format') || 'pdf';
    const reportType = req.nextUrl.searchParams.get('type') || 'full';

    await connectToDatabase();
    const userObjId = new mongoose.Types.ObjectId(session.userId);

    const [profile, healthRecords, prescriptions, schedules, emergencyContacts, doctorReports] =
      await Promise.all([
        PatientProfile.findOne({ userId: userObjId }).lean(),
        HealthRecord.find({ userId: userObjId }).sort({ recordedAt: -1 }).lean(),
        Prescription.find({ userId: userObjId }).sort({ createdAt: -1 }).lean(),
        MedicationSchedule.find({ userId: userObjId }).lean(),
        EmergencyContact.find({ userId: userObjId }).lean(),
        DoctorReport.find({ userId: userObjId }).sort({ generatedAt: -1 }).lean(),
      ]);

    await logAudit({
      userId: session.userId,
      action: 'EXPORT_DATA',
      req,
      details: {
        format,
        reportType,
        recordCounts: {
          vitals: healthRecords.length,
          prescriptions: prescriptions.length,
          schedules: schedules.length,
          reports: doctorReports.length,
        },
      },
    });

    if (format === 'json') {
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
    }

    // Aggregate metrics, symptom trajectory, allergies, conditions for Structured PDF
    let bpCount = 0;
    let sumSys = 0;
    let sumDia = 0;
    let glCount = 0;
    let sumGl = 0;
    let abnormalCount = 0;
    const symptomMap: Record<string, { count: number; severities: string[]; lastDate: Date }> = {};
    const allergiesSet = new Set<string>((profile?.allergies || []) as string[]);
    const conditionsSet = new Set<string>((profile?.chronicConditions || []) as string[]);

    for (const r of healthRecords as any[]) {
      if (r.isAbnormal) abnormalCount++;
      if (r.bloodPressure?.systolic && r.bloodPressure?.diastolic) {
        bpCount++;
        sumSys += r.bloodPressure.systolic;
        sumDia += r.bloodPressure.diastolic;
      }
      if (r.bloodGlucose?.value) {
        glCount++;
        sumGl += r.bloodGlucose.value;
      }
      if (Array.isArray(r.allergies)) r.allergies.forEach((a: string) => allergiesSet.add(a));
      if (Array.isArray(r.medicalConditions)) r.medicalConditions.forEach((c: string) => conditionsSet.add(c));
      if (Array.isArray(r.symptoms)) {
        for (const s of r.symptoms) {
          if (!symptomMap[s]) symptomMap[s] = { count: 0, severities: [], lastDate: new Date(r.recordedAt) };
          symptomMap[s].count++;
          if (r.severity) symptomMap[s].severities.push(r.severity);
          if (new Date(r.recordedAt) > symptomMap[s].lastDate) {
            symptomMap[s].lastDate = new Date(r.recordedAt);
          }
        }
      }
    }

    const avgBP = bpCount > 0 ? `${Math.round(sumSys / bpCount)}/${Math.round(sumDia / bpCount)} mmHg` : 'N/A';
    const avgGlucose = glCount > 0 ? `${Math.round(sumGl / glCount)} mg/dL` : 'N/A';

    const recurringSymptoms = Object.entries(symptomMap)
      .map(([symptom, d]) => ({
        symptom,
        frequency: d.count,
        predominantSeverity: d.severities.includes('severe')
          ? 'severe'
          : d.severities.includes('moderate')
          ? 'moderate'
          : d.severities.includes('mild')
          ? 'mild'
          : 'unreported',
        trend: d.count >= 2 ? 'recurring' : 'logged',
        lastDate: d.lastDate.toISOString(),
      }))
      .sort((a, b) => b.frequency - a.frequency);

    const followUpSuggestions: string[] = [];
    if (bpCount > 0 && sumSys / bpCount >= 135) {
      followUpSuggestions.push(`Blood pressure averages ${avgBP} — share morning/evening readings with a physician.`);
    }
    if (glCount > 0 && sumGl / glCount >= 140) {
      followUpSuggestions.push(`Blood glucose averages ${avgGlucose} — review glycemic trends during consultation.`);
    }
    if (recurringSymptoms.some((s) => s.frequency >= 2)) {
      const rec = recurringSymptoms.filter((s) => s.frequency >= 2).map((s) => s.symptom);
      followUpSuggestions.push(`Recurring symptoms detected (${rec.join(', ')}) — evaluate frequency and triggers.`);
    }
    if (followUpSuggestions.length === 0) {
      followUpSuggestions.push('Continue regular health tracking and review these baseline logs at your next checkup.');
    }

    const isDoctorSummary = reportType === 'doctor_summary';
    const pdfBuffer = buildStructuredHealthPdf(
      {
        title: isDoctorSummary ? 'Medora AI - 1-Click Doctor Consultation Summary' : 'Medora AI - Complete Personal Health Record',
        subtitle: isDoctorSummary
          ? 'Clinical Handover Brief (Vitals, Symptoms & Active Medications)'
          : 'Structured Medical History & Longitudinal Vitals Export',
        generatedAt: new Date().toISOString(),
        patient: {
          name: session.name || 'Patient',
          email: session.email || 'patient@medora.local',
          bloodGroup: profile?.bloodGroup,
          biologicalSex: profile?.biologicalSex,
          heightCm: profile?.heightCm,
          baseWeightKg: profile?.baseWeightKg,
          allergies: Array.from(allergiesSet),
          chronicConditions: Array.from(conditionsSet),
        },
        metrics: {
          totalRecords: healthRecords.length,
          abnormalEntries: abnormalCount,
          avgBloodPressure: avgBP,
          avgGlucose,
        },
        recurringSymptoms,
        followUpSuggestions,
        medicationSchedules: (schedules as any[]).map((s) => ({
          medicineName: s.medicineName,
          dosage: s.dosage,
          timeSlots: s.timeSlots || [],
          isActive: Boolean(s.isActive),
          instructions: s.instructions,
        })),
        records: (healthRecords as any[]).map((r) => ({
          recordedAt: new Date(r.recordedAt).toISOString(),
          source: r.source,
          isPatientConfirmed: r.isPatientConfirmed,
          symptoms: r.symptoms,
          duration: r.duration,
          severity: r.severity,
          bloodPressure: r.bloodPressure,
          bloodGlucose: r.bloodGlucose,
          bodyTemperature: r.bodyTemperature,
          oxygenSaturation: r.oxygenSaturation,
          weight: r.weight,
          medicationsMentioned: r.medicationsMentioned,
          abnormalFlags: r.abnormalFlags,
          notes: r.notes,
        })),
      },
      isDoctorSummary ? 15 : 60
    );

    if (isDoctorSummary) {
      DoctorReport.create({
        userId: userObjId,
        generatedAt: new Date(),
        dateRangeDays: 30,
        vitalsSummary: {
          avgBloodPressure: avgBP,
          avgGlucose,
          totalReadings: healthRecords.length,
          abnormalCount,
        },
        clinicalSynthesisText: followUpSuggestions.join(' '),
        activeMedications: (schedules as any[])
          .filter((s) => s.isActive)
          .map((s) => `${s.medicineName} (${s.dosage})`),
        symptomTimeline: recurringSymptoms.map((s) => `${s.symptom} (${s.frequency}x)`),
      }).catch(() => {});
    }

    const fileSlug = isDoctorSummary ? 'medora-doctor-summary' : 'medora-health-record';
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Length': String(pdfBuffer.length),
        'Content-Disposition': `attachment; filename="${fileSlug}-${new Date().toISOString().split('T')[0]}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Data Export Error:', error);
    return NextResponse.json({ error: 'Failed to export patient records.' }, { status: 500 });
  }
}
