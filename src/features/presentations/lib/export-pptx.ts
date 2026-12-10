import pptxgen from 'pptxgenjs'

import { parseImageAttributionFromNotes } from '#/integrations/wikimedia'

import type { PresentationTheme } from './presentation-theme'
import { resolvePresentationTheme } from './presentation-theme'

type Slide = {
  id: string
  order: number
  title: string
  content: string
  notes?: string | null
  imageUrl?: string | null
}

type ExportOptions = {
  title: string
  style: string
  tone: string
  layout: string
  slides: Slide[]
}

type Box = { x: number; y: number; w: number; h: number }

const SLIDE_H = 5.625

function frames(theme: PresentationTheme): {
  title: Box
  body: Box
  credit: Box
} {
  switch (theme.layout) {
    case 'visual':
      return {
        title: { x: 0.5, y: 3.35, w: 9, h: 0.9 },
        body: { x: 0.5, y: 4.3, w: 9, h: 0.85 },
        credit: { x: 0.5, y: 5.2, w: 9, h: 0.28 },
      }
    case 'text-heavy':
      return {
        title: { x: 0.45, y: 0.4, w: 5.9, h: 1.2 },
        body: { x: 0.45, y: 1.75, w: 5.9, h: 3.2 },
        credit: { x: 0.45, y: 5.15, w: 5.9, h: 0.28 },
      }
    case 'bullet-points':
      return {
        title: { x: 0.5, y: 0.35, w: 6.3, h: 1.05 },
        body: { x: 0.5, y: 1.55, w: 6.3, h: 3.35 },
        credit: { x: 0.5, y: 5.15, w: 6.3, h: 0.28 },
      }
    default:
      return {
        title: { x: 0.5, y: 0.55, w: 9, h: 1.35 },
        body: { x: 0.5, y: 2.05, w: 9, h: 2.8 },
        credit: { x: 0.5, y: 5.15, w: 9, h: 0.28 },
      }
  }
}

function tryAddImage(slide: pptxgen.Slide, imageUrl: string, box: Box) {
  slide.addImage({
    path: imageUrl,
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    sizing: { type: 'cover', w: box.w, h: box.h },
  })
}

function paintBackground(
  slide: pptxgen.Slide,
  theme: PresentationTheme,
  imageUrl?: string | null,
) {
  slide.background = { color: theme.background }
  if (!imageUrl) return

  try {
    if (theme.layout === 'text-heavy') {
      tryAddImage(slide, imageUrl, { x: 6.55, y: 0, w: 3.45, h: SLIDE_H })
      return
    }

    if (theme.layout === 'bullet-points') {
      tryAddImage(slide, imageUrl, { x: 7.15, y: 1.5, w: 2.35, h: 2.6 })
      return
    }

    tryAddImage(slide, imageUrl, { x: 0, y: 0, w: 10, h: SLIDE_H })
    slide.addShape('rect', {
      x: 0,
      y: 0,
      w: '100%',
      h: '100%',
      fill: {
        color: theme.background,
        transparency: Math.round((1 - theme.overlay) * 100),
      },
    })
  } catch {
    slide.background = { color: theme.background }
  }
}

function contentRuns(content: string, theme: PresentationTheme) {
  const lines = content
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const source = lines.length > 0 ? lines : [content]
  const asBullets = theme.layout === 'bullet-points'

  return source.map((line) => ({
    text: asBullets ? line.replace(/^[•\-*]\s*/, '') : line,
    options: {
      fontSize: theme.bodySize,
      fontFace: theme.fontFace,
      color: theme.muted,
      breakLine: true,
      ...(asBullets ? { bullet: true as const } : {}),
    },
  }))
}

export async function exportToPptx({
  title,
  style,
  tone,
  layout,
  slides,
}: ExportOptions) {
  const theme = resolvePresentationTheme({ style, tone, layout })
  const boxes = frames(theme)
  const pptx = new pptxgen()

  pptx.author = 'PPT AI'
  pptx.title = title
  pptx.subject = 'AI Generated Presentation'
  pptx.layout = 'LAYOUT_16x9'

  for (const slideData of slides) {
    const slide = pptx.addSlide()
    paintBackground(slide, theme, slideData.imageUrl)

    slide.addText(slideData.title, {
      ...boxes.title,
      fontSize: theme.titleSize,
      fontFace: theme.fontFace,
      color: theme.text,
      bold: true,
      valign: 'middle',
    })

    slide.addText(contentRuns(slideData.content, theme), {
      ...boxes.body,
      fontFace: theme.fontFace,
      valign: 'top',
      paraSpaceAfter: 8,
    })

    const attribution = parseImageAttributionFromNotes(slideData.notes)
    if (attribution && slideData.imageUrl) {
      slide.addText(attribution, {
        ...boxes.credit,
        fontSize: 9,
        fontFace: theme.fontFace,
        color: theme.muted,
        valign: 'bottom',
      })
    }

    if (slideData.notes) {
      slide.addNotes(slideData.notes)
    }
  }

  const filename = `${title.replace(/[^a-zA-Z0-9]/g, '_')}.pptx`
  await pptx.writeFile({ fileName: filename })

  return filename
}
