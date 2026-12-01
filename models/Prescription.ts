import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IParsedDrug {
  name: string;
  dosage: string;
  form?: string; // tablet, syrup, capsule, injection, etc.
  frequency?: string; // e.g. 1-0-1, OD, BD, TDS
  durationDays?: number;
  instructions?: string;
  matchedPackageName?: string;
  matchConfidence?: number;
  isMatchVerified?: boolean;
}

export interface IPrescription extends Document {
  userId: Types.ObjectId;
  doctorName?: string;
  clinicName?: string;
  issuedDate?: Date;
  rawOcrText?: string;
  fileUrl?: string;
  parsedDrugs: IParsedDrug[];
  patientConfirmed: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ParsedDrugSchema = new Schema<IParsedDrug>({
  name: { type: String, required: true },
  dosage: { type: String, required: true },
  form: { type: String, default: 'tablet' },
  frequency: { type: String },
  durationDays: { type: Number },
  instructions: { type: String },
  matchedPackageName: { type: String },
  matchConfidence: { type: Number },
  isMatchVerified: { type: Boolean, default: false },
});

const PrescriptionSchema = new Schema<IPrescription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    doctorName: { type: String },
    clinicName: { type: String },
    issuedDate: { type: Date, default: Date.now },
    rawOcrText: { type: String },
    fileUrl: { type: String },
    parsedDrugs: [ParsedDrugSchema],
    patientConfirmed: { type: Boolean, default: false, index: true },
    notes: { type: String },
  },
  { timestamps: true }
);

PrescriptionSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.models.Prescription || mongoose.model<IPrescription>('Prescription', PrescriptionSchema);
