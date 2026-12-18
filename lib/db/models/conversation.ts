import { Schema, model, models, type Model, type Types } from 'mongoose'

export interface ConversationMessage {
  _id: Types.ObjectId
  role: 'user' | 'assistant'
  content: string
  /** False when the assistant could not answer from the knowledge base. */
  grounded?: boolean
  /** For ungrounded replies: the question that could not be answered. */
  question?: string
  createdAt: Date
}

export interface ConversationDoc {
  _id: Types.ObjectId
  userId: Types.ObjectId
  visitorId: string
  firstQuestion: string
  messages: ConversationMessage[]
  messageCount: number
  lastActivityAt: Date
  createdAt: Date
}

const messageSchema = new Schema<ConversationMessage>(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    grounded: { type: Boolean },
    question: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

const conversationSchema = new Schema<ConversationDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    visitorId: { type: String, required: true },
    firstQuestion: { type: String, default: '' },
    messages: { type: [messageSchema], default: [] },
    messageCount: { type: Number, default: 0 },
    lastActivityAt: { type: Date, default: () => new Date() },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

conversationSchema.index({ userId: 1, lastActivityAt: -1 })

export const Conversation =
  (models.Conversation as Model<ConversationDoc>) || model<ConversationDoc>('Conversation', conversationSchema)
