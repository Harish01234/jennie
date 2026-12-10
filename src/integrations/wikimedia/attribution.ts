import type { FreePptImageResult } from './types'

/** Prefix used when appending image attribution to slide speaker notes. */
export const IMAGE_ATTRIBUTION_PREFIX = '[Image attribution] '

/** Human-readable attribution line stored in slide notes for PPT compliance. */
export function formatImageAttributionNote(image: FreePptImageResult): string {
  const byline = image.credit || image.artist || image.title
  return `${IMAGE_ATTRIBUTION_PREFIX}${byline}. License: ${image.license}. Source: ${image.sourceName} (${image.sourcePageUrl})`
}

/** Extract attribution line from slide notes, if present. */
export function parseImageAttributionFromNotes(
  notes: string | null | undefined,
): string | null {
  if (!notes) return null
  const line = notes
    .split('\n')
    .find((l) => l.startsWith(IMAGE_ATTRIBUTION_PREFIX))
  return line ? line.slice(IMAGE_ATTRIBUTION_PREFIX.length) : null
}

/** Separate editable speaker notes from the stored image-credit line. */
export function splitSlideNotes(notes: string | null | undefined): {
  userNotes: string
  attributionLine: string | null
} {
  if (!notes) return { userNotes: '', attributionLine: null }

  const lines = notes.split('\n')
  const attributionLine =
    lines.find((line) => line.startsWith(IMAGE_ATTRIBUTION_PREFIX)) ?? null
  const userNotes = lines
    .filter((line) => !line.startsWith(IMAGE_ATTRIBUTION_PREFIX))
    .join('\n')
    .trim()

  return { userNotes, attributionLine }
}

/** Store speaker notes with the original image-credit line reattached. */
export function joinSlideNotes(
  userNotes: string,
  attributionLine: string | null,
): string | null {
  const parts = [userNotes.trim(), attributionLine?.trim() ?? ''].filter(
    Boolean,
  )
  return parts.length > 0 ? parts.join('\n\n') : null
}
