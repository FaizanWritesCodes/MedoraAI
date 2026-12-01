import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import MedicineKnowledge from '@/models/MedicineKnowledge';
import {
  VERIFIED_MEDICINES,
  searchStaticMedicineDatabase,
  seedMedicineDatabase,
} from '@/lib/medicine-database';

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';

    await connectToDatabase();
    await seedMedicineDatabase();

    if (!query) {
      const list = await MedicineKnowledge.find().limit(25).lean();
      return NextResponse.json({
        success: true,
        medicines: list.length > 0 ? list : VERIFIED_MEDICINES,
      });
    }

    const staticMatch = searchStaticMedicineDatabase(query);
    const dbResults = await MedicineKnowledge.find({
      $or: [
        { brandName: { $regex: query, $options: 'i' } },
        { genericName: { $regex: query, $options: 'i' } },
        { indications: { $regex: query, $options: 'i' } },
      ],
    }).limit(10).lean();

    return NextResponse.json({
      success: true,
      medicines: dbResults,
      exactMatch: staticMatch,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Error querying medicine database' },
      { status: 500 }
    );
  }
}
