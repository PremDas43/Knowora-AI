import { Schema, model, models, type Model, type Types } from 'mongoose'

export interface UserDoc {
  _id: Types.ObjectId
  name: string
  email: string
  passwordHash: string
  emailVerified: boolean
  companyName: string
  website: string
  description: string
  /** Compressed logo as a base64 data URL (kept under 10 KB). */
  logo: string
  createdAt: Date
  updatedAt: Date
}

const userSchema = new Schema<UserDoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: false },
    companyName: { type: String, required: true, trim: true, maxlength: 120 },
    website: { type: String, default: '', trim: true },
    description: { type: String, default: '', maxlength: 600 },
    logo: { type: String, default: '' },
  },
  { timestamps: true },
)

export const User = (models.User as Model<UserDoc>) || model<UserDoc>('User', userSchema)
