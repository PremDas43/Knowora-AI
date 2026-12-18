import { z } from 'zod'

export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address')

export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use 72 characters or fewer')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/\d/, 'Include at least one number')

export const otpCodeSchema = z.string().regex(/^\d{6}$/, 'Enter the 6-digit verification code')

/**
 * Accepts "acme.com" or "https://acme.com/path" and always returns a clean absolute URL.
 * An empty value is allowed because the website is optional.
 */
export const websiteSchema = z
  .string()
  .trim()
  .max(200, 'Website address is too long')
  .transform((value, ctx) => {
    if (!value) return ''
    const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`
    try {
      const url = new URL(withProtocol)
      if (!url.hostname.includes('.')) throw new Error('Missing top level domain')
      return url.pathname === '/' && !url.search ? url.origin : url.href
    } catch {
      ctx.addIssue({ code: 'custom', message: 'Enter a valid website address' })
      return z.NEVER
    }
  })

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id')
