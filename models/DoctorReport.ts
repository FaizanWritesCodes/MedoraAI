import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IDoctorReport extends Document {
  userId: Types.ObjectId;
  generatedAt: Date;
  dateRange: {
    from: Date;
    to: Date;
  };
  summary: {
    patientOverview: string;
    vitalsOverview: string;
    activeMedications: string[];
    clinicalObservations: string[];
    questionsForDoctor: string[];
  };
  pdfPath?: string;
  approvedByPatient: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DoctorReportSchema = new Schema<IDoctorReport>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    generatedAt: { type: Date, default: Date.now, index: true },
    dateRange: {
      from: { type: Date, required: true },
      to: { type: Date, required: true },
    },
    summary: {
      patientOverview: { type: String, required: true },
      vitalsOverview: { type: String, required: true },
      activeMedications: [{ type: String }],
      clinicalObservations: [{ type: String }],
      questionsForDoctor: [{ type: String }],
    },
    pdfPath: { type: String },
    approvedByPatient: { type: Boolean, default: false },
  },
  { timestamps: true }
);

DoctorReportSchema.index({ userId: 1, generatedAt: -1 });

export default mongoose.models.DoctorReport || mongoose.model<IDoctorReport>('DoctorReport', DoctorReportSchema);
