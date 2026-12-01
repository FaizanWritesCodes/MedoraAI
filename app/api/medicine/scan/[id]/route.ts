import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import MedicineScan from '@/models/MedicineScan';
import { logAudit } from '@/lib/audit';
import {
  searchStaticMedicineDatabase,
  comparePackagingToPrescription,
} from '@/lib/medicine-database';
import mongoose from 'mongoose';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await connectToDatabase();

    const scan = await MedicineScan.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(user.userId),
    }).lean();

    if (!scan) {
      return NextResponse.json({ error: 'Scan record not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, scan });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error fetching scan' }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const {
      brandName,
      genericSalt,
      dosage,
      batchNumber,
      mfgDate,
      expiryDate,
      userNotes,
      prescribedDrugName,
      prescribedDosage,
    } = body;

    await connectToDatabase();

    const scan = await MedicineScan.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(user.userId),
    });

    if (!scan) {
      return NextResponse.json({ error: 'Scan record not found' }, { status: 404 });
    }

    // Update with user-corrected values
    scan.userCorrectedData = {
      brandName: brandName || scan.extractedData.brandName,
      genericSalt: genericSalt || scan.extractedData.genericSalt,
      dosage: dosage || scan.extractedData.dosage,
      batchNumber: batchNumber || scan.extractedData.batchNumber,
      mfgDate: mfgDate || scan.extractedData.mfgDate,
      expiryDate: expiryDate || scan.extractedData.expiryDate,
      userNotes,
    };
    scan.isConfirmed = true;
    scan.confirmedAt = new Date();

    // Re-evaluate prescription match with corrected values
    const effectiveBrand = scan.userCorrectedData.brandName || '';
    const effectiveSalt = scan.userCorrectedData.genericSalt || '';
    const effectiveDose = scan.userCorrectedData.dosage || '';
    const targetDrug = prescribedDrugName || scan.matchResult?.matchedPrescriptionDrug;
    const targetDose = prescribedDosage || scan.matchResult?.prescribedDosage;

    if (targetDrug) {
      const reComparison = comparePackagingToPrescription(
        effectiveBrand,
        effectiveSalt,
        effectiveDose,
        targetDrug,
        targetDose || ''
      );

      scan.matchResult = {
        matchedPrescriptionDrug: targetDrug,
        prescribedDosage: targetDose,
        isDosageMatch: reComparison.isDosageMatch,
        isSaltMatch: reComparison.isSaltMatch,
        isBrandMatch: reComparison.isBrandMatch,
        status: reComparison.status,
        notes: reComparison.notes,
        warning: reComparison.warning,
      };
    }

    await scan.save();

    await logAudit({
      userId: user.userId,
      action: 'MEDICINE_CONFIRM',
      details: {
        scanId: id,
        brandName: scan.userCorrectedData.brandName,
        isConfirmed: true,
      },
    });

    const verifiedDetails =
      searchStaticMedicineDatabase(effectiveBrand) ||
      searchStaticMedicineDatabase(effectiveSalt);

    return NextResponse.json({
      success: true,
      scan,
      verifiedDetails,
      message: 'OCR corrections verified and saved successfully.',
    });
  } catch (err: any) {
    console.error('Error updating scan correction:', err);
    return NextResponse.json(
      { error: err.message || 'Error updating scan correction' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await connectToDatabase();

    const deleted = await MedicineScan.findOneAndDelete({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(user.userId),
    });

    if (!deleted) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Scan deleted successfully' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error deleting scan' }, { status: 500 });
  }
}
