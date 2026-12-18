import { User } from '@/lib/db/models/user'
import { requireAuth } from '@/lib/auth/session'
import { syncCompanyProfile } from '@/lib/rag/company-profile'
import { ApiError } from '@/lib/http/api-error'
import { json, parseBody, route } from '@/lib/http/handler'
import { toPublicUser } from '@/lib/http/serializers'
import { companySchema } from '@/lib/validations/content'

export const PUT = route(async (request) => {
  const { user } = await requireAuth(request)
  const input = await parseBody(request, companySchema)

  const updated = await User.findByIdAndUpdate(
    user._id,
    { companyName: input.name, website: input.website, description: input.description },
    { new: true },
  ).lean()
  if (!updated) throw new ApiError(404, 'Account not found')

  // Re-index so the chatbot immediately reflects the new company details.
  await syncCompanyProfile(updated).catch((error) => console.error('[company] Profile indexing failed:', error))

  return json({ user: toPublicUser(updated) })
})
