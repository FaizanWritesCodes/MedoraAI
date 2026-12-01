import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IEmergencyContact extends Document {
  userId: Types.ObjectId;
  name: string;
  relationship: string;
  phoneNumber: string;
  email?: string;
  priority: number;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EmergencyContactSchema = new Schema<IEmergencyContact>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    relationship: { type: String, required: true, trim: true },
    phoneNumber: { type: String, required: true, trim: true },
    email: { type: String, trim: true },
    priority: { type: Number, default: 1 },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

EmergencyContactSchema.index({ userId: 1, priority: 1 });

export default mongoose.models.EmergencyContact || mongoose.model<IEmergencyContact>('EmergencyContact', EmergencyContactSchema);
