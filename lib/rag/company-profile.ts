import type { UserDoc } from '@/lib/db/models/user'
import { connectDb } from '@/lib/db/connect'
import { prepareChunks, saveChunks } from '@/lib/rag/ingest'

/**
 * Keeps a small "about the company" source in sync with the company settings,
 * so visitors can ask who the company is and get a grounded answer without any extra setup.
 */
export async function syncCompanyProfile(user: Pick<UserDoc, '_id' | 'companyName' | 'website' | 'description'>) {
  const lines = [`Company name: ${user.companyName}`]
  if (user.website) lines.push(`Website: ${user.website}`)
  if (user.description) lines.push(`About the company: ${user.description}`)

  await connectDb()
  const title = `About ${user.companyName}`
  const prepared = await prepareChunks(title, lines.join('\n'))

  await saveChunks({ userId: user._id, sourceType: 'company', sourceId: user._id, title }, prepared)
}
