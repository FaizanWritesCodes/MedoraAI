import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IExtractedMedicineData {
  brandName?: string;
  genericSalt?: string;
  dosage?: string;
  batchNumber?: string;
  mfgDate?: string;
  expiryDate?: string;
  confidenceScore: number; // 0 to 100
  confidenceLevel: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface IPrescriptionMatchResult {
  matchedPrescriptionDrug?: string;
  prescribedDosage?: string;
  isDosageMatch: boolean;
  isSaltMatch: boolean;
  isBrandMatch: boolean;
  status:
    | 'EXACT_MATCH'
    | 'SALT_MATCH_DIFFERENT_BRAND'
    | 'DOSAGE_MISMATCH'
    | 'NOT_PRESCRIBED'
    | 'NO_PRESCRIPTION_LINKED';
  notes: string;
  warning?: string;
}

export interface IMedicineScan extends Document {
  userId: Types.ObjectId;
  prescriptionId?: Types.ObjectId;
  scannedAt: Date;
  imageUrl?: string;
  rawOcrText: string;
  extractedData: IExtractedMedicineData;
  userCorrectedData?: {
    brandName?: string;
    genericSalt?: string;
    dosage?: string;
    batchNumber?: string;
    mfgDate?: string;
    expiryDate?: string;
    userNotes?: string;
  };
  isConfirmed: boolean;
  confirmedAt?: Date;
  matchResult?: IPrescriptionMatchResult;
  isExpired?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ExtractedDataSchema = new Schema<IExtractedMedicineData>({
  brandName: { type: String },
  genericSalt: { type: String },
  dosage: { type: String },
  batchNumber: { type: String },
  mfgDate: { type: String },
  expiryDate: { type: String },
  confidenceScore: { type: Number, default: 0 },
  confidenceLevel: { type: String, enum: ['HIGH', 'MEDIUM', 'LOW'], default: 'LOW' },
});

const MatchResultSchema = new Schema<IPrescriptionMatchResult>({
  matchedPrescriptionDrug: { type: String },
  prescribedDosage: { type: String },
  isDosageMatch: { type: Boolean, default: false },
  isSaltMatch: { type: Boolean, default: false },
  isBrandMatch: { type: Boolean, default: false },
  status: {
    type: String,
    enum: [
      'EXACT_MATCH',
      'SALT_MATCH_DIFFERENT_BRAND',
      'DOSAGE_MISMATCH',
      'NOT_PRESCRIBED',
      'NO_PRESCRIPTION_LINKED',
    ],
    default: 'NO_PRESCRIPTION_LINKED',
  },
  notes: { type: String },
  warning: { type: String },
});

const MedicineScanSchema = new Schema<IMedicineScan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    prescriptionId: { type: Schema.Types.ObjectId, ref: 'Prescription' },
    scannedAt: { type: Date, default: Date.now },
    imageUrl: { type: String },
    rawOcrText: { type: String, default: '' },
    extractedData: { type: ExtractedDataSchema, required: true },
    userCorrectedData: {
      brandName: { type: String },
      genericSalt: { type: String },
      dosage: { type: String },
      batchNumber: { type: String },
      mfgDate: { type: String },
      expiryDate: { type: String },
      userNotes: { type: String },
    },
    isConfirmed: { type: Boolean, default: false, index: true },
    confirmedAt: { type: Date },
    matchResult: { type: MatchResultSchema },
    isExpired: { type: Boolean, default: false },
  },
  { timestamps: true }
);

MedicineScanSchema.index({ userId: 1, scannedAt: -1 });

export default mongoose.models.MedicineScan ||
  mongoose.model<IMedicineScan>('MedicineScan', MedicineScanSchema);
