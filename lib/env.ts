import { z } from 'zod'

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value)

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  // Optional: lets server components reach the API over a private network address.
  INTERNAL_APP_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),

  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  MONGODB_VECTOR_INDEX: z.preprocess(emptyToUndefined, z.string().optional()),

  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters'),

  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  GEMINI_CHAT_MODEL: z.string().default('gemini-2.5-flash'),
  GEMINI_EMBEDDING_MODEL: z.string().default('gemini-embedding-001'),

  RAG_MIN_SCORE: z.coerce.number().min(0).max(1).default(0.5),
  RAG_TOP_K: z.coerce.number().int().min(1).max(20).default(6),

  SMTP_HOST: z.preprocess(emptyToUndefined, z.string().optional()),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_USER: z.preprocess(emptyToUndefined, z.string().optional()),
  SMTP_PASS: z.preprocess(emptyToUndefined, z.string().optional()),
  SMTP_FROM: z.string().default('Knowora AI <no-reply@knowora.ai>'),
  CONTACT_TO_EMAIL: z.preprocess(emptyToUndefined, z.string().email().optional()),
})

export type Env = z.infer<typeof schema>

let cached: Env | undefined

/** Validated environment. Parsed lazily so `next build` doesn't need real secrets. */
export function env(): Env {
  if (cached) return cached

  const result = schema.safeParse(process.env)
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')
    throw new Error(`Invalid environment configuration -> ${problems}`)
  }

  cached = result.data
  return cached
}

export const isProduction = () => process.env.NODE_ENV === 'production'
