import type {
  SlideLayout,
  SlideStyle,
  SlideTone,
} from '#/features/presentations/constant/presentation-options'
import {
  LAYOUT_OPTIONS,
  SLIDE_STYLES,
  TONE_OPTIONS,
} from '#/features/presentations/constant/presentation-options'

const styleValues = new Set<string>(SLIDE_STYLES.map((item) => item.value))
const toneValues = new Set<string>(TONE_OPTIONS.map((item) => item.value))
const layoutValues = new Set<string>(LAYOUT_OPTIONS.map((item) => item.value))

export function parseSlideStyle(value: string): SlideStyle {
  return styleValues.has(value) ? (value as SlideStyle) : 'professional'
}

export function parseSlideTone(value: string): SlideTone {
  return toneValues.has(value) ? (value as SlideTone) : 'formal'
}

export function parseSlideLayout(value: string): SlideLayout {
  return layoutValues.has(value) ? (value as SlideLayout) : 'balanced'
}

type StyleTokens = {
  background: string
  text: string
  muted: string
  accent: string
  fontFace: string
  overlay: number
  light: boolean
}

const styleTokens: Record<SlideStyle, StyleTokens> = {
  minimal: {
    background: 'F7F7F5',
    text: '1A1A1A',
    muted: '4B5563',
    accent: '111111',
    fontFace: 'Calibri',
    overlay: 0.84,
    light: true,
  },
  professional: {
    background: '0F172A',
    text: 'F8FAFC',
    muted: 'CBD5E1',
    accent: '38BDF8',
    fontFace: 'Calibri',
    overlay: 0.58,
    light: false,
  },
  creative: {
    background: '1E1B4B',
    text: 'FAF5FF',
    muted: 'E9D5FF',
    accent: 'F472B6',
    fontFace: 'Georgia',
    overlay: 0.5,
    light: false,
  },
  bold: {
    background: '111111',
    text: 'FFFFFF',
    muted: 'E5E5E5',
    accent: 'FACC15',
    fontFace: 'Arial',
    overlay: 0.62,
    light: false,
  },
}

export type PresentationTheme = {
  style: SlideStyle
  tone: SlideTone
  layout: SlideLayout
  background: string
  text: string
  muted: string
  accent: string
  fontFace: string
  fontStack: string
  titleSize: number
  bodySize: number
  overlay: number
  light: boolean
}

const fontStacks: Record<string, string> = {
  Georgia: 'Georgia, "Times New Roman", serif',
  'Trebuchet MS': '"Trebuchet MS", "Segoe UI", sans-serif',
  Arial: 'Arial, Helvetica, sans-serif',
  Calibri: 'Calibri, "Segoe UI", sans-serif',
}

export function resolvePresentationTheme(input: {
  style: string
  tone: string
  layout: string
}): PresentationTheme {
  const style = parseSlideStyle(input.style)
  const tone = parseSlideTone(input.tone)
  const layout = parseSlideLayout(input.layout)
  const base = styleTokens[style]

  let fontFace = base.fontFace
  let titleSize = 34
  let bodySize = 18

  switch (tone) {
    case 'formal':
      fontFace = 'Georgia'
      titleSize = 30
      bodySize = 15
      break
    case 'casual':
      fontFace = 'Trebuchet MS'
      titleSize = 36
      bodySize = 20
      break
    case 'persuasive':
      titleSize = 42
      bodySize = 18
      break
    case 'informative':
      titleSize = 28
      bodySize = 17
      break
  }

  const overlay =
    layout === 'visual' ? Math.min(base.overlay + 0.08, 0.9) : base.overlay

  return {
    style,
    tone,
    layout,
    background: base.background,
    text: base.text,
    muted: base.muted,
    accent: base.accent,
    fontFace,
    fontStack: fontStacks[fontFace] ?? fontStacks.Calibri,
    titleSize,
    bodySize,
    overlay,
    light: base.light,
  }
}

export function themeColor(hex: string) {
  return `#${hex}`
}
