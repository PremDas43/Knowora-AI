import type { UserDoc } from '@/lib/db/models/user'

export type PublicUser = {
  id: string
  name: string
  email: string
  company: { name: string; website: string; description: string; logo: string }
}

export function toPublicUser(user: UserDoc): PublicUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    company: { name: user.companyName, website: user.website, description: user.description, logo: user.logo },
  }
}
