type ChunkOptions = { size?: number; overlap?: number }

/**
 * Splits text into overlapping chunks that respect paragraph and sentence boundaries,
 * so an embedding never covers half a thought.
 */
export function chunkText(raw: string, { size = 1000, overlap = 150 }: ChunkOptions = {}): string[] {
  const paragraphs = normalise(raw)
    .split(/\n{2,}/)
    .flatMap((paragraph) => splitLongText(paragraph, size))
    .filter(Boolean)

  const chunks: string[] = []
  let current = ''

  for (const paragraph of paragraphs) {
    const joined = current ? `${current}\n\n${paragraph}` : paragraph

    if (joined.length <= size) {
      current = joined
      continue
    }

    if (current) chunks.push(current)
    // Start the next chunk with the tail of the previous one so context carries across the boundary.
    current = overlapTail(current, overlap) ? `${overlapTail(current, overlap)}\n\n${paragraph}` : paragraph
    if (current.length > size * 1.5) current = paragraph
  }

  if (current.trim()) chunks.push(current)
  return chunks
}

function normalise(text: string) {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Breaks one oversized paragraph into sentence-sized pieces, then into hard slices as a last resort. */
function splitLongText(text: string, size: number): string[] {
  if (text.length <= size) return [text]

  const sentences = text.split(/(?<=[.!?।])\s+|\n/).filter(Boolean)
  const pieces: string[] = []
  let current = ''

  for (const sentence of sentences) {
    if (sentence.length > size) {
      if (current) pieces.push(current)
      current = ''
      for (let start = 0; start < sentence.length; start += size) pieces.push(sentence.slice(start, start + size))
      continue
    }

    const joined = current ? `${current} ${sentence}` : sentence
    if (joined.length <= size) {
      current = joined
    } else {
      pieces.push(current)
      current = sentence
    }
  }

  if (current) pieces.push(current)
  return pieces
}

function overlapTail(text: string, overlap: number) {
  if (!text || overlap <= 0) return ''
  const tail = text.slice(-overlap)
  const firstSpace = tail.indexOf(' ')
  // Cut at a word boundary so the chunk doesn't begin mid-word.
  return (firstSpace > 0 && text.length > overlap ? tail.slice(firstSpace + 1) : tail).trim()
}
