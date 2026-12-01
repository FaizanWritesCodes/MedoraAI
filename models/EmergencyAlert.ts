import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAlertDispatch {
  contactId?: Types.ObjectId;
  contactName: string;
  phoneNumber: string;
  channel: 'sms' | 'webhook' | 'call';
  status: 'pending' | 'dispatched' | 'delivered' | 'failed';
  providerMessageId?: string;
  failureReason?: string;
  dispatchedAt?: Date;
  deliveredAt?: Date;
}

export interface IEmergencyAlert extends Document {
  userId: Types.ObjectId;
  triggeredAt: Date;
  location?: {
    latitude: number;
    longitude: number;
    accuracyMeters?: number;
    addressText?: string;
  };
  emergencyType?: string;
  symptomsReported?: string[];
  patientNotes?: string;
  dispatches: IAlertDispatch[];
  isResolved: boolean;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AlertDispatchSchema = new Schema<IAlertDispatch>({
  contactId: { type: Schema.Types.ObjectId, ref: 'EmergencyContact' },
  contactName: { type: String, required: true },
  phoneNumber: { type: String, required: true },
  channel: { type: String, enum: ['sms', 'webhook', 'call'], default: 'sms' },
  status: { type: String, enum: ['pending', 'dispatched', 'delivered', 'failed'], default: 'pending' },
  providerMessageId: { type: String },
  failureReason: { type: String },
  dispatchedAt: { type: Date },
  deliveredAt: { type: Date },
});

const EmergencyAlertSchema = new Schema<IEmergencyAlert>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    triggeredAt: { type: Date, default: Date.now, index: true },
    location: {
      latitude: { type: Number },
      longitude: { type: Number },
      accuracyMeters: { type: Number },
      addressText: { type: String },
    },
    emergencyType: { type: String, default: 'CRITICAL_ASSISTANCE' },
    symptomsReported: [{ type: String }],
    patientNotes: { type: String },
    dispatches: [AlertDispatchSchema],
    isResolved: { type: Boolean, default: false, index: true },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

EmergencyAlertSchema.index({ userId: 1, triggeredAt: -1 });

export default mongoose.models.EmergencyAlert || mongoose.model<IEmergencyAlert>('EmergencyAlert', EmergencyAlertSchema);
