import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import MedicationSchedule from '@/models/MedicationSchedule';
import mongoose from 'mongoose';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid reminder ID' }, { status: 400 });
    }

    await connectToDatabase();

    const schedule = await MedicationSchedule.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(user.userId),
    });

    if (!schedule) {
      return NextResponse.json({ error: 'Reminder not found or unauthorized' }, { status: 404 });
    }

    const body = await req.json();
    const action = body?.action;

    if (action === 'taken' || action === 'skipped') {
      const now = new Date();
      schedule.logs.push({
        scheduledFor: now,
        actionTakenAt: now,
        status: action,
        notes: typeof body?.notes === 'string' ? body.notes : undefined,
      });
    } else if (action === 'toggle') {
      schedule.isActive = !schedule.isActive;
    } else {
      if (typeof body?.dosage === 'string') schedule.dosage = body.dosage.trim();
      if (typeof body?.instructions === 'string') schedule.instructions = body.instructions.trim();
      if (Array.isArray(body?.timeSlots)) schedule.timeSlots = body.timeSlots;
    }

    await schedule.save();

    return NextResponse.json({ success: true, schedule });
  } catch (error: any) {
    console.error('Error updating reminder:', error);
    return NextResponse.json({ error: error.message || 'Failed to update reminder' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid reminder ID' }, { status: 400 });
    }

    await connectToDatabase();

    const deleted = await MedicationSchedule.findOneAndDelete({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(user.userId),
    });

    if (!deleted) {
      return NextResponse.json({ error: 'Reminder not found or unauthorized' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Reminder deleted' });
  } catch (error: any) {
    console.error('Error deleting reminder:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete reminder' }, { status: 500 });
  }
}
