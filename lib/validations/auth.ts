import { z } from 'zod'
import { emailSchema, otpCodeSchema, passwordSchema, websiteSchema } from '@/lib/validations/common'

const passwordsMatch = <T extends { confirm: string }>(value: T, key: keyof T) => value[key] === value.confirm

// ---- Server payloads ----

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  company: z.string().trim().min(2, 'Company name must be at least 2 characters').max(120),
  email: emailSchema,
  website: websiteSchema.default(''),
  password: passwordSchema,
})

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(200),
})

export const verifyOtpSchema = z.object({ email: emailSchema, code: otpCodeSchema })
export const emailOnlySchema = z.object({ email: emailSchema })
export const resetPasswordSchema = z.object({ email: emailSchema, code: otpCodeSchema, password: passwordSchema })
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(200), newPassword: passwordSchema })
export const profileSchema = z.object({ name: z.string().trim().min(2, 'Enter your name').max(80) })

// ---- Form schemas (same rules plus "confirm password") ----

export const registerFormSchema = registerSchema
  .extend({ confirm: z.string() })
  .refine((v) => passwordsMatch(v, 'password'), { path: ['confirm'], message: 'Passwords do not match' })

export const resetFormSchema = z
  .object({ code: otpCodeSchema, password: passwordSchema, confirm: z.string() })
  .refine((v) => passwordsMatch(v, 'password'), { path: ['confirm'], message: 'Passwords do not match' })

export const changePasswordFormSchema = z
  .object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: passwordSchema, confirm: z.string() })
  .refine((v) => passwordsMatch(v, 'newPassword'), { path: ['confirm'], message: 'Passwords do not match' })

export type RegisterFormInput = z.input<typeof registerFormSchema>
export type RegisterFormOutput = z.output<typeof registerFormSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type EmailOnlyInput = z.infer<typeof emailOnlySchema>
export type ResetFormInput = z.input<typeof resetFormSchema>
export type ResetFormOutput = z.output<typeof resetFormSchema>
export type ChangePasswordFormInput = z.input<typeof changePasswordFormSchema>
