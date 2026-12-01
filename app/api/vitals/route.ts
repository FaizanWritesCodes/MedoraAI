import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import HealthRecord from '@/models/HealthRecord';
import { logAudit } from '@/lib/audit';
import { evaluateVitals, VitalsInput } from '@/lib/vitals-analysis';
import mongoose from 'mongoose';

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || !user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const daysParam = searchParams.get('days');
    const limitParam = searchParams.get('limit');

    const query: any = {
      userId: new mongoose.Types.ObjectId(user.userId),
    };

    if (daysParam && daysParam !== 'all') {
      const days = parseInt(daysParam, 10);
      if (!isNaN(days) && days > 0) {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);
        query.recordedAt = { $gte: cutoff };
      }
    }

    const limit = limitParam ? parseInt(limitParam, 10) : 100;
    const records = await HealthRecord.find(query)
      .sort({ recordedAt: -1 })
      .limit(limit)
      .lean();

    // Compute basic aggregated trends for the patient
    let totalBPReadings = 0;
    let sumSystolic = 0;
    let sumDiastolic = 0;
    let totalGlucoseReadings = 0;
    let sumGlucose = 0;
    let abnormalCount = 0;

    for (const r of records) {
      if (r.isAbnormal) abnormalCount++;
      if (r.bloodPressure?.systolic && r.bloodPressure?.diastolic) {
        totalBPReadings++;
        sumSystolic += r.bloodPressure.systolic;
        sumDiastolic += r.bloodPressure.diastolic;
      }
      if (r.bloodGlucose?.value) {
        totalGlucoseReadings++;
        sumGlucose += r.bloodGlucose.value;
      }
    }

    const stats = {
      totalRecords: records.length,
      abnormalCount,
      avgBloodPressure:
        totalBPReadings > 0
          ? `${Math.round(sumSystolic / totalBPReadings)}/${Math.round(sumDiastolic / totalBPReadings)}`
          : null,
      avgGlucose:
        totalGlucoseReadings > 0
          ? Math.round(sumGlucose / totalGlucoseReadings)
          : null,
      latestRecord: records.length > 0 ? records[0] : null,
    };

    return NextResponse.json({
      success: true,
      records,
      stats,
    });
  } catch (error: any) {
    console.error('Error fetching vitals (returning resilient empty state):', error);
    return NextResponse.json({
      success: true,
      records: [],
      stats: null,
      message: 'Database temporarily unavailable; initialized empty tracker state',
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || !user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const body: VitalsInput = await req.json();

    // Clinical evaluation: abnormal flags & BMI calculation
    const evaluation = evaluateVitals(body);

    const recordData: any = {
      userId: new mongoose.Types.ObjectId(user.userId),
      recordedAt: new Date(),
      recordType: body.recordType || 'vital',
      isAbnormal: evaluation.isAbnormal,
      abnormalFlags: evaluation.abnormalFlags,
      notes: body.notes || '',
      symptoms: body.symptoms || [],
      duration: body.duration,
      frequency: body.frequency,
      severity: body.severity || null,
      medicationsMentioned: body.medicationsMentioned || [],
      source: 'manual_entry',
      status: 'patient_confirmed',
      isPatientConfirmed: true,
    };

    if (body.bloodPressure?.systolic && body.bloodPressure?.diastolic) {
      recordData.bloodPressure = {
        systolic: Number(body.bloodPressure.systolic),
        diastolic: Number(body.bloodPressure.diastolic),
        pulse: body.bloodPressure.pulse ? Number(body.bloodPressure.pulse) : undefined,
      };
    }

    if (body.bloodGlucose?.value) {
      recordData.bloodGlucose = {
        value: Number(body.bloodGlucose.value),
        context: body.bloodGlucose.context || 'random',
      };
    }

    if (body.bodyTemperature?.value) {
      recordData.bodyTemperature = {
        value: Number(body.bodyTemperature.value),
        unit: body.bodyTemperature.unit || 'C',
      };
    }

    if (body.weight?.value) {
      recordData.weight = {
        value: Number(body.weight.value),
        bmi: evaluation.computedBmi,
      };
    }

    if (body.oxygenSaturation?.spo2) {
      recordData.oxygenSaturation = {
        spo2: Number(body.oxygenSaturation.spo2),
      };
    }

    const createdRecord = await HealthRecord.create(recordData);

    // Audit log entry
    await logAudit({
      userId: user.userId,
      action: 'CREATE_VITAL',
      req,
      details: {
        recordId: createdRecord._id.toString(),
        isAbnormal: evaluation.isAbnormal,
        abnormalFlags: evaluation.abnormalFlags,
        urgency: evaluation.urgency,
      },
    });

    return NextResponse.json(
      {
        success: true,
        record: createdRecord,
        evaluation,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error logging vital record:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error saving vitals' },
      { status: 500 }
    );
  }
}
