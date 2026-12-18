import { Schema, model, models, type Model, type Types } from 'mongoose'

export type ChunkSourceType = 'knowledge' | 'document' | 'company'

export interface ChunkDoc {
  _id: Types.ObjectId
  userId: Types.ObjectId
  sourceType: ChunkSourceType
  sourceId: Types.ObjectId
  sourceTitle: string
  position: number
  text: string
  /** Normalised Gemini embedding. */
  embedding: number[]
}

const chunkSchema = new Schema<ChunkDoc>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  sourceType: { type: String, enum: ['knowledge', 'document', 'company'], required: true },
  sourceId: { type: Schema.Types.ObjectId, required: true },
  sourceTitle: { type: String, required: true },
  position: { type: Number, required: true },
  text: { type: String, required: true },
  embedding: { type: [Number], required: true },
})

chunkSchema.index({ userId: 1, sourceId: 1 })

export const Chunk = (models.Chunk as Model<ChunkDoc>) || model<ChunkDoc>('Chunk', chunkSchema)
