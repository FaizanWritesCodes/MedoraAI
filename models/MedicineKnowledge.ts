import mongoose, { Schema, Document } from 'mongoose';

export interface IMedicineKnowledge extends Document {
  brandName: string;
  genericName: string; // Active chemical salt / ingredient
  category: string; // e.g. Analgesic, Antibiotic, Antidiabetic, Antihypertensive
  standardStrengths: string[]; // e.g. ["500mg", "650mg"]
  indications: string[]; // e.g. ["Fever", "Mild to moderate pain", "Headache"]
  adultDosage: string; // standard recommended dosage guidance
  commonSideEffects: string[];
  warnings: string[];
  storageAdvice: string;
  scheduleType: 'OTC' | 'Schedule H' | 'Schedule H1' | 'Prescription Only';
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MedicineKnowledgeSchema = new Schema<IMedicineKnowledge>(
  {
    brandName: { type: String, required: true, index: true },
    genericName: { type: String, required: true, index: true },
    category: { type: String, required: true },
    standardStrengths: [{ type: String }],
    indications: [{ type: String }],
    adultDosage: { type: String, required: true },
    commonSideEffects: [{ type: String }],
    warnings: [{ type: String }],
    storageAdvice: { type: String, default: 'Store in a cool, dry place away from direct sunlight.' },
    scheduleType: {
      type: String,
      enum: ['OTC', 'Schedule H', 'Schedule H1', 'Prescription Only'],
      default: 'Schedule H',
    },
    isVerified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

MedicineKnowledgeSchema.index({ brandName: 'text', genericName: 'text' });

export default mongoose.models.MedicineKnowledge ||
  mongoose.model<IMedicineKnowledge>('MedicineKnowledge', MedicineKnowledgeSchema);
