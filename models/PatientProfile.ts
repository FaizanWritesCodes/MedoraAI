import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPatientProfile extends Document {
  userId: Types.ObjectId;
  dateOfBirth?: Date;
  biologicalSex?: 'male' | 'female' | 'other';
  bloodGroup?: string;
  heightCm?: number;
  baseWeightKg?: number;
  allergies: string[];
  chronicConditions: string[];
  familyHistory: string[];
  emergencyNotes?: string;
  consentSettings: {
    allowLocationForSOS: boolean;
    shareDataWithDoctor: boolean;
    storeHealthHistoryLocally: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const PatientProfileSchema = new Schema<IPatientProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    dateOfBirth: { type: Date },
    biologicalSex: { type: String, enum: ['male', 'female', 'other'] },
    bloodGroup: { type: String },
    heightCm: { type: Number },
    baseWeightKg: { type: Number },
    allergies: [{ type: String, trim: true }],
    chronicConditions: [{ type: String, trim: true }],
    familyHistory: [{ type: String, trim: true }],
    emergencyNotes: { type: String, maxlength: 500 },
    consentSettings: {
      allowLocationForSOS: { type: Boolean, default: true },
      shareDataWithDoctor: { type: Boolean, default: true },
      storeHealthHistoryLocally: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export default mongoose.models.PatientProfile || mongoose.model<IPatientProfile>('PatientProfile', PatientProfileSchema);
