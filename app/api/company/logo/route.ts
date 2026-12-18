import { User } from '@/lib/db/models/user'
import { requireAuth } from '@/lib/auth/session'
import { compressLogo, MAX_LOGO_UPLOAD_BYTES } from '@/lib/image/compress-logo'
import { ApiError } from '@/lib/http/api-error'
import { json, route } from '@/lib/http/handler'
import { rateLimit } from '@/lib/http/rate-limit'
import { toPublicUser } from '@/lib/http/serializers'

export const runtime = 'nodejs'

export const POST = route(async (request) => {
  const { user } = await requireAuth(request)
  rateLimit(`logo:${user._id}`, { limit: 20, windowMs: 60 * 60 * 1000 })

  const form = await request.formData().catch(() => null)
  const file = form?.get('logo')
  if (!(file instanceof File)) throw new ApiError(400, 'Choose an image to upload.', 'NO_FILE')
  if (file.size > MAX_LOGO_UPLOAD_BYTES) throw new ApiError(413, 'Please choose a logo smaller than 5 MB.', 'FILE_TOO_LARGE')

  // The upload only lives in memory. What gets saved is the compressed base64 version.
  const logo = await compressLogo(Buffer.from(await file.arrayBuffer()))
  const updated = await User.findByIdAndUpdate(user._id, { logo }, { new: true }).lean()

  return json({ user: toPublicUser(updated ?? user) })
})

export const DELETE = route(async (request) => {
  const { user } = await requireAuth(request)
  const updated = await User.findByIdAndUpdate(user._id, { logo: '' }, { new: true }).lean()
  return json({ user: toPublicUser(updated ?? user) })
})
