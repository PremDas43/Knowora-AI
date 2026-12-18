import { Schema, model, models, type Model } from 'mongoose'

export type OtpPurpose = 'register' | 'reset'

export interface OtpDoc {
  email: string
  purpose: OtpPurpose
  codeHash: string
  attempts: number
  lastSentAt: Date
  expiresAt: Date
}

const otpSchema = new Schema<OtpDoc>({
  email: { type: String, required: true, lowercase: true },
  purpose: { type: String, enum: ['register', 'reset'], required: true },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  lastSentAt: { type: Date, required: true },
  // MongoDB removes the document itself once this date has passed.
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
})

otpSchema.index({ email: 1, purpose: 1 }, { unique: true })

export const Otp = (models.Otp as Model<OtpDoc>) || model<OtpDoc>('Otp', otpSchema)
