import { Schema, model, models, type Model, type Types } from 'mongoose'

export interface SessionDoc {
  _id: Types.ObjectId
  userId: Types.ObjectId
  userAgent: string
  ip: string
  expiresAt: Date
  createdAt: Date
}

const sessionSchema = new Schema<SessionDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userAgent: { type: String, default: '' },
    ip: { type: String, default: '' },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

export const Session = (models.Session as Model<SessionDoc>) || model<SessionDoc>('Session', sessionSchema)
