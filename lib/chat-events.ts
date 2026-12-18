/** One line of the newline-delimited JSON stream the public chat endpoint sends. */
export type ChatSource = { title: string }

export type ChatEvent =
  | { type: 'start'; conversationId: string }
  | { type: 'delta'; text: string }
  | { type: 'sources'; sources: ChatSource[] }
  | { type: 'error'; message: string }
  | { type: 'done' }
