import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IMedicationDetail {
  name: string;
  dosage?: string;
  frequency?: string;
}

export interface IHealthRecord extends Document {
  userId: Types.ObjectId;
  recordedAt: Date;
  recordType: 'symptom' | 'vital' | 'medication' | 'condition' | 'allergy' | 'lifestyle' | 'mixed';
  bloodPressure?: {
    systolic: number;
    diastolic: number;
    pulse?: number;
  };
  bloodGlucose?: {
    value: number; // in mg/dL
    context: 'fasting' | 'post_prandial' | 'bedtime' | 'random';
  };
  bodyTemperature?: {
    value: number;
    unit: 'C' | 'F';
  };
  weight?: {
    value: number; // in kg
    bmi?: number;
  };
  oxygenSaturation?: {
    spo2: number; // in %
  };
  symptoms?: string[];
  duration?: string;
  frequency?: string;
  severity?: 'mild' | 'moderate' | 'severe' | null;
  medicationsMentioned?: string[];
  medicationDetails?: IMedicationDetail[];
  allergies?: string[];
  medicalConditions?: string[];
  medicalHistory?: string[];
  lifestyleFactors?: string[];
  ambiguousFields?: string[];
  source?: 'chat_conversation' | 'conversation' | 'manual_entry';
  status?: 'user_reported' | 'patient_confirmed' | 'ai_observation';
  isPatientConfirmed?: boolean;
  notes?: string;
  isAbnormal: boolean;
  abnormalFlags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const HealthRecordSchema = new Schema<IHealthRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recordedAt: { type: Date, default: Date.now, index: true },
    recordType: {
      type: String,
      enum: ['symptom', 'vital', 'medication', 'condition', 'allergy', 'lifestyle', 'mixed'],
      default: 'symptom',
    },
    bloodPressure: {
      systolic: { type: Number, min: 40, max: 300 },
      diastolic: { type: Number, min: 30, max: 200 },
      pulse: { type: Number, min: 30, max: 250 },
    },
    bloodGlucose: {
      value: { type: Number, min: 20, max: 800 },
      context: { type: String, enum: ['fasting', 'post_prandial', 'bedtime', 'random'], default: 'random' },
    },
    bodyTemperature: {
      value: { type: Number, min: 30, max: 115 },
      unit: { type: String, enum: ['C', 'F'], default: 'C' },
    },
    weight: {
      value: { type: Number, min: 2, max: 400 },
      bmi: { type: Number },
    },
    oxygenSaturation: {
      spo2: { type: Number, min: 50, max: 100 },
    },
    symptoms: [{ type: String, trim: true }],
    duration: { type: String, trim: true },
    frequency: { type: String, trim: true },
    severity: { type: String, enum: ['mild', 'moderate', 'severe'], default: null },
    medicationsMentioned: [{ type: String, trim: true }],
    medicationDetails: [
      {
        name: { type: String, trim: true },
        dosage: { type: String, trim: true },
        frequency: { type: String, trim: true },
      },
    ],
    allergies: [{ type: String, trim: true }],
    medicalConditions: [{ type: String, trim: true }],
    medicalHistory: [{ type: String, trim: true }],
    lifestyleFactors: [{ type: String, trim: true }],
    ambiguousFields: [{ type: String, trim: true }],
    source: {
      type: String,
      enum: ['chat_conversation', 'conversation', 'manual_entry'],
      default: 'chat_conversation',
    },
    status: {
      type: String,
      enum: ['user_reported', 'patient_confirmed', 'ai_observation'],
      default: 'user_reported',
    },
    isPatientConfirmed: { type: Boolean, default: false },
    notes: { type: String, maxlength: 1000 },
    isAbnormal: { type: Boolean, default: false, index: true },
    abnormalFlags: [{ type: String }],
  },
  { timestamps: true }
);

// Compound index for efficient user-specific timeline queries
HealthRecordSchema.index({ userId: 1, recordedAt: -1 });

// Clear stale model definition during Next.js HMR so schema updates apply immediately
if (process.env.NODE_ENV !== 'production' && mongoose.models.HealthRecord) {
  delete mongoose.models.HealthRecord;
}

export default mongoose.models.HealthRecord || mongoose.model<IHealthRecord>('HealthRecord', HealthRecordSchema);
