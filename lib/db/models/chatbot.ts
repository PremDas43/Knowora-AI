import { Schema, model, models, type Model, type Types } from 'mongoose'
import { CHATBOT_COLORS, type ChatbotColor } from '@/lib/constants'

export interface ChatbotDoc {
  _id: Types.ObjectId
  userId: Types.ObjectId
  /** Public slug used in /chat/[token]. Missing until the owner generates the URL. */
  token?: string
  name: string
  welcome: string
  color: ChatbotColor
  instructions: string
  suggestedQuestions: string[]
  enabled: boolean
  createdAt: Date
  updatedAt: Date
}

const chatbotSchema = new Schema<ChatbotDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    token: { type: String, unique: true, sparse: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    welcome: { type: String, default: '', maxlength: 200 },
    color: { type: String, enum: CHATBOT_COLORS, default: 'indigo' },
    instructions: { type: String, default: '', maxlength: 500 },
    suggestedQuestions: { type: [String], default: [] },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true },
)

export const Chatbot = (models.Chatbot as Model<ChatbotDoc>) || model<ChatbotDoc>('Chatbot', chatbotSchema)
