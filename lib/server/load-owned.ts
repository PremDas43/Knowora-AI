import { Types } from 'mongoose'
import type { Model } from 'mongoose'
import { notFound } from '@/lib/http/api-error'

/** Loads a document only if it belongs to this user. Foreign ids look exactly like missing ones. */
export async function loadOwned<T extends { userId: Types.ObjectId }>(model: Model<T>, id: string, userId: Types.ObjectId) {
  if (!Types.ObjectId.isValid(id)) throw notFound()
  const doc = await model.findOne({ _id: id, userId } as never)
  if (!doc) throw notFound()
  return doc
}
