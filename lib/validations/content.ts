import { z } from 'zod'
import { CHATBOT_COLORS, KNOWLEDGE_CATEGORIES } from '@/lib/constants'
import { emailSchema, objectIdSchema, websiteSchema } from '@/lib/validations/common'

export const knowledgeSchema = z.object({
  title: z.string().trim().min(2, 'Give this entry a title').max(160),
  category: z.enum(KNOWLEDGE_CATEGORIES).default('General'),
  body: z.string().trim().min(10, 'Write at least a sentence or two').max(20000, 'Keep each entry under 20,000 characters'),
})

export const companySchema = z.object({
  name: z.string().trim().min(2, 'Company name must be at least 2 characters').max(120),
  website: websiteSchema.default(''),
  description: z.string().trim().max(600, 'Keep the description under 600 characters').default(''),
})

export const chatbotConfigSchema = z.object({
  name: z.string().trim().min(2, 'Give your assistant a name').max(40),
  welcome: z.string().trim().max(200).default(''),
  color: z.enum(CHATBOT_COLORS).default('indigo'),
  instructions: z.string().trim().max(500).default(''),
  suggestedQuestions: z.array(z.string().trim().max(80)).max(4).default([]),
  enabled: z.boolean().default(true),
})

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Type a message first').max(1000, 'Please keep your question under 1,000 characters'),
  conversationId: objectIdSchema.optional(),
  visitorId: z.string().min(8).max(64),
})

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  subject: z.string().trim().min(2).max(120),
  message: z.string().trim().min(10, 'Tell us a little more').max(3000),
})

export type KnowledgeInput = z.input<typeof knowledgeSchema>
export type CompanyInput = z.input<typeof companySchema>
export type ChatbotConfigInput = z.input<typeof chatbotConfigSchema>
