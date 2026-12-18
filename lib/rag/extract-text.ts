import mammoth from 'mammoth'
import { ApiError } from '@/lib/http/api-error'

export const SUPPORTED_EXTENSIONS = ['pdf', 'docx', 'txt', 'md'] as const
export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number]

export function getExtension(filename: string) {
  return filename.split('.').pop()?.toLowerCase() ?? ''
}

export function isSupportedExtension(extension: string): extension is SupportedExtension {
  return (SUPPORTED_EXTENSIONS as readonly string[]).includes(extension)
}

/** Node 20 doesn't have Promise.withResolvers yet, and the PDF library needs it. */
function ensurePromiseWithResolvers() {
  const PromiseWithResolvers = Promise as unknown as { withResolvers?: () => unknown }
  if (typeof PromiseWithResolvers.withResolvers === 'function') return

  PromiseWithResolvers.withResolvers = function withResolvers<T>() {
    let resolve!: (value: T | PromiseLike<T>) => void
    let reject!: (reason?: unknown) => void
    const promise = new Promise<T>((res, rej) => {
      resolve = res
      reject = rej
    })
    return { promise, resolve, reject }
  }
}

/** Reads every page of a PDF and joins the text. The legacy build is meant for older Node versions. */
async function extractPdfText(buffer: Buffer): Promise<string> {
  ensurePromiseWithResolvers()
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')

  const document = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
  }).promise

  let text = ''
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
    const page = await document.getPage(pageNumber)
    const content = await page.getTextContent()
    text += content.items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '')).join('') + '\n\n'
  }

  return text
}

/** Reads plain text out of an uploaded file entirely in memory. Nothing touches the disk. */
export async function extractDocumentText(extension: SupportedExtension, buffer: Buffer): Promise<string> {
  // Check the file signature so a renamed file can't be pushed through the wrong parser.
  if (extension === 'pdf' && buffer.subarray(0, 4).toString() !== '%PDF') throw invalidFile('PDF')
  if (extension === 'docx' && buffer.subarray(0, 2).toString() !== 'PK') throw invalidFile('Word')

  try {
    if (extension === 'pdf') return await extractPdfText(buffer)

    if (extension === 'docx') {
      const result = await mammoth.extractRawText({ buffer })
      return result.value
    }

    return buffer.toString('utf8')
  } catch (error) {
    console.error('[documents] Text extraction failed:', error)
    throw new ApiError(422, 'We could not read that file. It may be damaged or password protected.', 'UNREADABLE_FILE')
  }
}

function invalidFile(kind: string) {
  return new ApiError(422, `That file doesn't look like a valid ${kind} document.`, 'INVALID_FILE')
}