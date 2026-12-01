import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import PatientProfile from '@/models/PatientProfile';
import mongoose from 'mongoose';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const profile = await PatientProfile.findOne({
      userId: new mongoose.Types.ObjectId(user.userId),
    }).lean();

    return NextResponse.json({
      success: true,
      profile: profile || {
        bloodGroup: '',
        biologicalSex: undefined,
        heightCm: undefined,
        baseWeightKg: undefined,
        allergies: [],
        chronicConditions: [],
        familyHistory: [],
        emergencyNotes: '',
      },
    });
  } catch (error) {
    console.error('Error fetching patient profile:', error);
    return NextResponse.json({ success: true, profile: null });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    await connectToDatabase();

    const parseCsv = (val: any): string[] => {
      if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
      if (typeof val === 'string') return val.split(',').map((v) => v.trim()).filter(Boolean);
      return [];
    };

    const update: any = {
      allergies: parseCsv(body?.allergies),
      chronicConditions: parseCsv(body?.chronicConditions),
      familyHistory: parseCsv(body?.familyHistory),
    };

    if (typeof body?.bloodGroup === 'string') update.bloodGroup = body.bloodGroup.trim();
    if (body?.biologicalSex === 'male' || body?.biologicalSex === 'female' || body?.biologicalSex === 'other') {
      update.biologicalSex = body.biologicalSex;
    }
    if (body?.heightCm) update.heightCm = Number(body.heightCm);
    if (body?.baseWeightKg) update.baseWeightKg = Number(body.baseWeightKg);
    if (typeof body?.emergencyNotes === 'string') update.emergencyNotes = body.emergencyNotes.slice(0, 500);

    const profile = await PatientProfile.findOneAndUpdate(
      { userId: new mongoose.Types.ObjectId(user.userId) },
      { $set: update },
      { new: true, upsert: true }
    ).lean();

    return NextResponse.json({ success: true, profile });
  } catch (error: any) {
    console.error('Error updating profile:', error);
    return NextResponse.json({ error: error.message || 'Failed to save profile' }, { status: 500 });
  }
}
