import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import DoctorReport from '@/models/DoctorReport';
import mongoose from 'mongoose';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const reports = await DoctorReport.find({
      userId: new mongoose.Types.ObjectId(user.userId),
    })
      .sort({ generatedAt: -1 })
      .limit(20)
      .lean();

    return NextResponse.json({ success: true, reports });
  } catch (error) {
    console.warn('Error fetching doctor reports:', error);
    return NextResponse.json({ success: true, reports: [] });
  }
}
