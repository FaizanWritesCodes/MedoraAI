import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IMedicationLog {
  scheduledFor: Date;
  actionTakenAt?: Date;
  status: 'pending' | 'taken' | 'skipped' | 'missed';
  notes?: string;
}

export interface IMedicationSchedule extends Document {
  userId: Types.ObjectId;
  prescriptionId?: Types.ObjectId;
  medicineName: string;
  dosage: string;
  form: string;
  instructions?: string;
  startDate: Date;
  endDate?: Date;
  timeSlots: string[]; // e.g. ["08:00", "14:00", "20:00"]
  isActive: boolean;
  logs: IMedicationLog[];
  createdAt: Date;
  updatedAt: Date;
}

const MedicationLogSchema = new Schema<IMedicationLog>({
  scheduledFor: { type: Date, required: true },
  actionTakenAt: { type: Date },
  status: { type: String, enum: ['pending', 'taken', 'skipped', 'missed'], default: 'pending' },
  notes: { type: String },
});

const MedicationScheduleSchema = new Schema<IMedicationSchedule>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    prescriptionId: { type: Schema.Types.ObjectId, ref: 'Prescription' },
    medicineName: { type: String, required: true, trim: true },
    dosage: { type: String, required: true },
    form: { type: String, default: 'tablet' },
    instructions: { type: String },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    timeSlots: [{ type: String, required: true }],
    isActive: { type: Boolean, default: true, index: true },
    logs: [MedicationLogSchema],
  },
  { timestamps: true }
);

MedicationScheduleSchema.index({ userId: 1, isActive: 1 });

export default mongoose.models.MedicationSchedule || mongoose.model<IMedicationSchedule>('MedicationSchedule', MedicationScheduleSchema);
