import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import MedicationSchedule from '@/models/MedicationSchedule';
import { logAudit } from '@/lib/audit';
import mongoose from 'mongoose';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const schedules = await MedicationSchedule.find({
      userId: new mongoose.Types.ObjectId(user.userId),
    })
      .sort({ isActive: -1, createdAt: -1 })
      .lean();

    const todayStr = new Date().toISOString().split('T')[0];
    let takenToday = 0;
    let totalActiveSlots = 0;

    for (const s of schedules) {
      if (!s.isActive) continue;
      totalActiveSlots += Math.max(1, (s.timeSlots || []).length);
      const todayLogs = (s.logs || []).filter(
        (l: any) =>
          l.status === 'taken' &&
          new Date(l.actionTakenAt || l.scheduledFor).toISOString().split('T')[0] === todayStr
      );
      takenToday += todayLogs.length;
    }

    return NextResponse.json({
      success: true,
      schedules,
      stats: {
        activeCount: schedules.filter((s: any) => s.isActive).length,
        takenToday,
        totalActiveSlots,
        adherencePct:
          totalActiveSlots > 0 ? Math.min(100, Math.round((takenToday / totalActiveSlots) * 100)) : 0,
      },
    });
  } catch (error) {
    console.error('Error fetching reminders:', error);
    return NextResponse.json({ success: true, schedules: [], stats: { activeCount: 0, takenToday: 0, totalActiveSlots: 0, adherencePct: 0 } });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const medicineName = String(body?.medicineName || '').trim();
    const dosage = String(body?.dosage || 'As directed').trim();
    const form = String(body?.form || 'tablet').trim();
    const instructions = String(body?.instructions || 'Follow physician or label guidance').trim();
    const timeSlots =
      Array.isArray(body?.timeSlots) && body.timeSlots.length > 0
        ? body.timeSlots.map((t: any) => String(t).trim()).filter(Boolean)
        : ['09:00', '21:00'];

    if (!medicineName) {
      return NextResponse.json({ error: 'Medicine name is required' }, { status: 400 });
    }

    await connectToDatabase();

    // Prevent duplicate active reminders for the exact same medicine
    const existing = await MedicationSchedule.findOne({
      userId: new mongoose.Types.ObjectId(user.userId),
      medicineName: { $regex: new RegExp(`^${medicineName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      isActive: true,
    });

    if (existing) {
      return NextResponse.json({
        success: true,
        alreadyExists: true,
        schedule: existing,
        message: `Active reminder already exists for ${existing.medicineName}`,
      });
    }

    const schedule = await MedicationSchedule.create({
      userId: new mongoose.Types.ObjectId(user.userId),
      medicineName,
      dosage,
      form,
      instructions,
      timeSlots,
      isActive: true,
      logs: [],
    });

    await logAudit({
      userId: user.userId,
      action: 'UPDATE_MEDICATION',
      req,
      details: { createdReminderId: schedule._id.toString(), medicineName },
    });

    return NextResponse.json({ success: true, schedule }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating reminder:', error);
    return NextResponse.json({ error: error.message || 'Failed to create reminder' }, { status: 500 });
  }
}
