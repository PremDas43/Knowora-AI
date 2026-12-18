'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChatEvent, ChatSource } from '@/lib/chat-events'

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: ChatSource[]
  /** True from the moment the question is sent until the last character is on screen. */
  streaming?: boolean
  failed?: boolean
}

const VISITOR_KEY = 'knowora-visitor-id'

/** A random id that lets the server group a visitor's messages into one conversation. */
function getVisitorId() {
  try {
    const saved = localStorage.getItem(VISITOR_KEY)
    if (saved) return saved
    const created = crypto.randomUUID()
    localStorage.setItem(VISITOR_KEY, created)
    return created
  } catch {
    return crypto.randomUUID()
  }
}

type LiveStream = {
  messageId: string
  /** Everything received from the network so far. */
  received: string
  /** How many characters have been revealed on screen. */
  shown: number
  networkDone: boolean
}

let counter = 0
const nextId = () => `m${Date.now()}-${counter++}`

/**
 * Sends questions to the chat API and reveals the answer like a typewriter.
 * Network chunks arrive in bursts, so they are buffered and released a few characters per frame.
 * The bigger the backlog, the faster it types, which keeps the text from falling behind.
 */
export function useChatStream(token: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)

  const conversationId = useRef<string | undefined>(undefined)
  const live = useRef<LiveStream | null>(null)
  const frame = useRef<number | null>(null)
  const abort = useRef<AbortController | null>(null)
  const finish = useRef<(() => void) | null>(null)

  const patchMessage = useCallback((id: string, patch: Partial<ChatMessage>) => {
    setMessages((current) => current.map((message) => (message.id === id ? { ...message, ...patch } : message)))
  }, [])

  const pump = useCallback(() => {
    const stream = live.current
    if (!stream) return

    const backlog = stream.received.length - stream.shown
    if (backlog > 0) {
      stream.shown = Math.min(stream.received.length, stream.shown + Math.max(1, Math.ceil(backlog / 18)))
      patchMessage(stream.messageId, { content: stream.received.slice(0, stream.shown) })
    }

    if (stream.networkDone && stream.shown >= stream.received.length) {
      patchMessage(stream.messageId, { streaming: false })
      live.current = null
      frame.current = null
      setIsStreaming(false)
      finish.current?.()
      return
    }

    frame.current = requestAnimationFrame(pump)
  }, [patchMessage])

  useEffect(
    () => () => {
      abort.current?.abort()
      if (frame.current) cancelAnimationFrame(frame.current)
    },
    [],
  )

  const send = useCallback(
    async (text: string) => {
      const question = text.trim()
      if (!question || live.current) return

      const assistantId = nextId()
      setMessages((current) => [
        ...current,
        { id: nextId(), role: 'user', content: question },
        { id: assistantId, role: 'assistant', content: '', streaming: true },
      ])
      setIsStreaming(true)

      live.current = { messageId: assistantId, received: '', shown: 0, networkDone: false }
      const stream = live.current
      const controller = new AbortController()
      abort.current = controller
      frame.current = requestAnimationFrame(pump)

      const finished = new Promise<void>((resolve) => (finish.current = resolve))

      const fail = (message: string) => {
        stream.received = stream.received ? `${stream.received}\n\n${message}` : message
        patchMessage(assistantId, { failed: true })
      }

      try {
        const response = await fetch(`/api/public/chat/${token}`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: question, conversationId: conversationId.current, visitorId: getVisitorId() }),
          signal: controller.signal,
        })

        if (!response.ok || !response.body) {
          const body = await response.json().catch(() => null)
          fail(body?.error ?? 'Something went wrong. Please try again.')
        } else {
          const reader = response.body.getReader()
          const decoder = new TextDecoder()
          let pending = ''

          const handleLine = (line: string) => {
            if (!line.trim()) return
            const event = JSON.parse(line) as ChatEvent
            if (event.type === 'start') conversationId.current = event.conversationId
            else if (event.type === 'delta') stream.received += event.text
            else if (event.type === 'sources') patchMessage(assistantId, { sources: event.sources })
            else if (event.type === 'error') fail(event.message)
          }

          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            pending += decoder.decode(value, { stream: true })
            const lines = pending.split('\n')
            pending = lines.pop() ?? ''
            lines.forEach(handleLine)
          }
          handleLine(pending)
        }
      } catch (error) {
        // Pressing Stop aborts the request on purpose, anything else is a real network problem.
        if (!controller.signal.aborted) fail('The connection was interrupted. Please try again.')
      }

      stream.networkDone = true
      await finished
    },
    [token, pump, patchMessage],
  )

  /** Stops the answer where it is and keeps whatever was already shown. */
  const stop = useCallback(() => {
    abort.current?.abort()
    const stream = live.current
    if (stream) stream.received = stream.received.slice(0, stream.shown)
  }, [])

  const reset = useCallback(() => {
    abort.current?.abort()
    if (frame.current) cancelAnimationFrame(frame.current)
    live.current = null
    frame.current = null
    conversationId.current = undefined
    setMessages([])
    setIsStreaming(false)
  }, [])

  return { messages, isStreaming, send, stop, reset }
}
