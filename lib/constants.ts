// Shared by the database models, the validation schemas and the UI.
// It must stay free of server-only imports so client components can use it too.

export const CHATBOT_COLORS = ['indigo', 'slate', 'blue'] as const
export type ChatbotColor = (typeof CHATBOT_COLORS)[number]

export const KNOWLEDGE_CATEGORIES = ['General', 'Company info', 'Support', 'Policies', 'Documentation', 'Products'] as const

/** Tailwind classes per theme color. Written out in full so Tailwind can see them. */
export const COLOR_STYLES: Record<ChatbotColor, { solid: string; swatch: string }> = {
  indigo: { solid: 'bg-primary', swatch: 'bg-primary' },
  slate: { solid: 'bg-slate-700', swatch: 'bg-slate-700' },
  blue: { solid: 'bg-blue-700', swatch: 'bg-blue-700' },
}
