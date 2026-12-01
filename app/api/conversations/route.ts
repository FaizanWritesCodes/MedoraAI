import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import Conversation from '@/models/Conversation';
import mongoose from 'mongoose';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const conv = await Conversation.findOne({
      userId: new mongoose.Types.ObjectId(user.userId),
    })
      .sort({ updatedAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      messages: conv?.messages || [],
    });
  } catch (error) {
    console.warn('Error loading conversation history:', error);
    return NextResponse.json({ success: true, messages: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const sanitized = rawMessages
      .filter((m: any) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-30)
      .map((m: any) => ({
        id: String(m.id || `${m.role}-${Date.now()}`),
        role: m.role,
        content: m.content.slice(0, 6000),
        createdAt: m.createdAt ? new Date(m.createdAt) : new Date(),
      }));

    if (sanitized.length === 0) {
      return NextResponse.json({ success: true });
    }

    await connectToDatabase();
    await Conversation.findOneAndUpdate(
      { userId: new mongoose.Types.ObjectId(user.userId) },
      { $set: { messages: sanitized } },
      { upsert: true }
    );

    return NextResponse.json({ success: true, count: sanitized.length });
  } catch (error) {
    console.warn('Error saving conversation history:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    await Conversation.deleteMany({ userId: new mongoose.Types.ObjectId(user.userId) });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.warn('Error clearing conversation history:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
