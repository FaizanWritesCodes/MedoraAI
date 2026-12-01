import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import HealthRecord from '@/models/HealthRecord';
import { evaluateVitals, VitalsInput } from '@/lib/vitals-analysis';
import { logAudit } from '@/lib/audit';
import mongoose from 'mongoose';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || !user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid record ID' }, { status: 400 });
    }

    await connectToDatabase();

    const record = await HealthRecord.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(user.userId),
    }).lean();

    if (!record) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    return NextResponse.json({ success: true, record });
  } catch (error: any) {
    console.error('Error fetching vital record:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch record' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || !user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid record ID' }, { status: 400 });
    }

    await connectToDatabase();

    const existing = await HealthRecord.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(user.userId),
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    const body = await req.json();

    if (body.bloodPressure !== undefined) {
      existing.bloodPressure =
        body.bloodPressure?.systolic && body.bloodPressure?.diastolic
          ? {
              systolic: Number(body.bloodPressure.systolic),
              diastolic: Number(body.bloodPressure.diastolic),
              pulse: body.bloodPressure.pulse ? Number(body.bloodPressure.pulse) : undefined,
            }
          : undefined;
    }

    if (body.bloodGlucose !== undefined) {
      existing.bloodGlucose = body.bloodGlucose?.value
        ? {
            value: Number(body.bloodGlucose.value),
            context: body.bloodGlucose.context || 'random',
          }
        : undefined;
    }

    if (body.bodyTemperature !== undefined) {
      existing.bodyTemperature = body.bodyTemperature?.value
        ? {
            value: Number(body.bodyTemperature.value),
            unit: body.bodyTemperature.unit || 'F',
          }
        : undefined;
    }

    if (body.weight !== undefined) {
      existing.weight = body.weight?.value ? { value: Number(body.weight.value), bmi: existing.weight?.bmi } : undefined;
    }

    if (body.oxygenSaturation !== undefined) {
      existing.oxygenSaturation = body.oxygenSaturation?.spo2
        ? { spo2: Number(body.oxygenSaturation.spo2) }
        : undefined;
    }

    if (Array.isArray(body.symptoms)) existing.symptoms = body.symptoms;
    if (body.duration !== undefined) existing.duration = body.duration || undefined;
    if (body.frequency !== undefined) existing.frequency = body.frequency || undefined;
    if (body.severity !== undefined) {
      existing.severity =
        body.severity === 'mild' || body.severity === 'moderate' || body.severity === 'severe'
          ? body.severity
          : null;
    }
    if (Array.isArray(body.medicationsMentioned)) existing.medicationsMentioned = body.medicationsMentioned;
    if (Array.isArray(body.allergies)) existing.allergies = body.allergies;
    if (Array.isArray(body.medicalConditions)) existing.medicalConditions = body.medicalConditions;
    if (Array.isArray(body.lifestyleFactors)) existing.lifestyleFactors = body.lifestyleFactors;
    if (typeof body.notes === 'string') existing.notes = body.notes.slice(0, 1000);

    // Editing or explicitly confirming elevates record verification status
    existing.isPatientConfirmed = body.isPatientConfirmed ?? true;
    existing.status = existing.isPatientConfirmed ? 'patient_confirmed' : existing.status;

    const evalInput: VitalsInput = {
      bloodPressure: existing.bloodPressure,
      bloodGlucose: existing.bloodGlucose,
      bodyTemperature: existing.bodyTemperature,
      weight: body.weight?.heightCm
        ? { value: existing.weight?.value, heightCm: Number(body.weight.heightCm) }
        : existing.weight,
      oxygenSaturation: existing.oxygenSaturation,
      symptoms: existing.symptoms,
    };

    const evaluation = evaluateVitals(evalInput);
    if (evaluation.computedBmi && existing.weight) {
      existing.weight.bmi = evaluation.computedBmi;
    }
    existing.isAbnormal = evaluation.isAbnormal;
    existing.abnormalFlags = evaluation.abnormalFlags;

    await existing.save();

    await logAudit({
      userId: user.userId,
      action: 'UPDATE_MEDICATION',
      req,
      details: {
        updatedVitalRecordId: id,
        isAbnormal: evaluation.isAbnormal,
        isPatientConfirmed: existing.isPatientConfirmed,
      },
    });

    return NextResponse.json({ success: true, record: existing, evaluation });
  } catch (error: any) {
    console.error('Error updating vital record:', error);
    return NextResponse.json({ error: error.message || 'Failed to update record' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || !user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid record ID' }, { status: 400 });
    }

    await connectToDatabase();

    // Strict tenancy check: record must belong to session user
    const deletedRecord = await HealthRecord.findOneAndDelete({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(user.userId),
    });

    if (!deletedRecord) {
      return NextResponse.json(
        { error: 'Record not found or unauthorized' },
        { status: 404 }
      );
    }

    await logAudit({
      userId: user.userId,
      action: 'UPDATE_MEDICATION',
      req,
      details: { deletedVitalRecordId: id },
    });

    return NextResponse.json({
      success: true,
      message: 'Vital record successfully deleted',
    });
  } catch (error: any) {
    console.error('Error deleting vital record:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete record' },
      { status: 500 }
    );
  }
}
