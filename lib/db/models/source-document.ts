import { Schema, model, models, type Model, type Types } from 'mongoose'

/**
 * Metadata about an uploaded file. The file itself is never stored,
 * only the text chunks and embeddings that were extracted from it.
 */
export interface SourceDocumentDoc {
  _id: Types.ObjectId
  userId: Types.ObjectId
  name: string
  extension: string
  size: number
  chunkCount: number
  createdAt: Date
}

const sourceDocumentSchema = new Schema<SourceDocumentDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 255 },
    extension: { type: String, required: true },
    size: { type: Number, required: true },
    chunkCount: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

export const SourceDocument =
  (models.SourceDocument as Model<SourceDocumentDoc>) || model<SourceDocumentDoc>('SourceDocument', sourceDocumentSchema)
