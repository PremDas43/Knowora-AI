import sharp from 'sharp'
import { ApiError } from '@/lib/http/api-error'

/** The final data URL (not just the image bytes) stays under this many characters. */
export const MAX_LOGO_DATA_URL_LENGTH = 10 * 1024
export const MAX_LOGO_UPLOAD_BYTES = 5 * 1024 * 1024

const ALLOWED_INPUT_FORMATS = ['png', 'jpeg', 'webp', 'gif', 'svg']

// Try larger and nicer first, then step down until the result fits the budget.
const DIMENSIONS = [192, 160, 128, 96, 72, 56]
const QUALITIES = [85, 70, 55, 40, 25]

/**
 * Turns any uploaded logo into a small WebP and returns it as a base64 data URL.
 * Transparency is kept, the aspect ratio is kept, and the image is never enlarged.
 */
export async function compressLogo(input: Buffer): Promise<string> {
  let format: string | undefined

  try {
    format = (await sharp(input, { limitInputPixels: 40_000_000 }).metadata()).format
  } catch {
    throw new ApiError(422, 'That file is not a valid image.', 'INVALID_IMAGE')
  }

  if (!format || !ALLOWED_INPUT_FORMATS.includes(format)) {
    throw new ApiError(422, 'Please upload a PNG, JPG, WebP or SVG logo.', 'INVALID_IMAGE')
  }

  for (const size of DIMENSIONS) {
    for (const quality of QUALITIES) {
      const output = await sharp(input, { limitInputPixels: 40_000_000 })
        .rotate() // respect the camera orientation flag, then strip all metadata
        .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
        .webp({ quality, effort: 5, alphaQuality: Math.min(quality + 10, 100) })
        .toBuffer()

      const dataUrl = `data:image/webp;base64,${output.toString('base64')}`
      if (dataUrl.length < MAX_LOGO_DATA_URL_LENGTH) return dataUrl
    }
  }

  throw new ApiError(422, 'This image is too detailed to shrink under 10 KB. Try a simpler logo.', 'IMAGE_TOO_COMPLEX')
}
