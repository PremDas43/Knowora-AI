import { Schema, model, models, type Model, type Types } from 'mongoose'

export interface KnowledgeEntryDoc {
  _id: Types.ObjectId
  userId: Types.ObjectId
  title: string
  body: string
  category: string
  createdAt: Date
  updatedAt: Date
}

const knowledgeEntrySchema = new Schema<KnowledgeEntryDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, required: true, maxlength: 20000 },
    category: { type: String, default: 'General' },
  },
  { timestamps: true },
)

export const KnowledgeEntry =
  (models.KnowledgeEntry as Model<KnowledgeEntryDoc>) || model<KnowledgeEntryDoc>('KnowledgeEntry', knowledgeEntrySchema)
