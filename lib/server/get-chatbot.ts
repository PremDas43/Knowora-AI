import { Chatbot } from '@/lib/db/models/chatbot'
import type { UserDoc } from '@/lib/db/models/user'

/** Every account has exactly one chatbot. It is created with friendly defaults the first time it's needed. */
export async function getOrCreateChatbot(user: Pick<UserDoc, '_id' | 'companyName'>) {
  const existing = await Chatbot.findOne({ userId: user._id })
  if (existing) return existing

  return Chatbot.create({
    userId: user._id,
    name: `${user.companyName} Assistant`.slice(0, 40),
    welcome: `Hi! I'm here to help you learn about ${user.companyName}. What would you like to know?`.slice(0, 200),
  })
}
