import { useEffect, useState } from 'react'

import {
  parseImageAttributionFromNotes,
  splitSlideNotes,
} from '#/integrations/wikimedia'
import { cn } from '#/lib/utils'

import type { PresentationTheme } from '#/features/presentations/lib/presentation-theme'
import { themeColor } from '#/features/presentations/lib/presentation-theme'

type SlidePreviewProps = {
  slide: {
    id: string
    order: number
    title: string
    content: string
    notes?: string | null
    imageUrl?: string | null
  }
  theme: PresentationTheme
  isFullscreen?: boolean
}

function SlideBody({
  content,
  theme,
  fontSize,
}: {
  content: string
  theme: PresentationTheme
  fontSize: string
}) {
  if (theme.layout !== 'bullet-points') {
    return (
      <p
        className="whitespace-pre-line"
        style={{ color: themeColor(theme.muted), fontSize }}
      >
        {content}
      </p>
    )
  }

  const lines = content
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  return (
    <ul
      className="space-y-1.5"
      style={{ color: themeColor(theme.muted), fontSize }}
    >
      {(lines.length > 0 ? lines : [content]).map((line, index) => (
        <li key={index} className="flex gap-2">
          <span style={{ color: themeColor(theme.accent) }} aria-hidden>
            •
          </span>
          <span>{line.replace(/^[•\-*]\s*/, '')}</span>
        </li>
      ))}
    </ul>
  )
}

export function SlidePreview({
  slide,
  theme,
  isFullscreen,
}: SlidePreviewProps) {
  const [imageLoaded, setImageLoaded] = useState(false)
  const { userNotes } = splitSlideNotes(slide.notes)
  const attribution = parseImageAttributionFromNotes(slide.notes)
  const showFullBleed = theme.layout === 'visual' || theme.layout === 'balanced'
  const titleSize = isFullscreen
    ? `${Math.round(theme.titleSize * 1.35)}px`
    : `${Math.round(theme.titleSize * 0.72)}px`
  const bodySize = isFullscreen
    ? `${Math.round(theme.bodySize * 1.35)}px`
    : `${Math.max(13, Math.round(theme.bodySize * 0.8))}px`

  useEffect(() => {
    setImageLoaded(false)
  }, [slide.id, slide.imageUrl])

  return (
    <div
      className={cn(
        'overflow-hidden',
        isFullscreen ? 'h-full w-full' : 'rounded-2xl border border-border/60',
      )}
      style={{
        backgroundColor: themeColor(theme.background),
        color: themeColor(theme.text),
        fontFamily: theme.fontStack,
      }}
    >
      <div
        className={cn(
          'relative',
          isFullscreen ? 'h-full w-full' : 'aspect-video',
        )}
      >
        {slide.imageUrl && showFullBleed && (
          <img
            src={slide.imageUrl}
            alt=""
            className={cn(
              'absolute inset-0 h-full w-full object-cover',
              imageLoaded ? 'opacity-100' : 'opacity-0',
            )}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageLoaded(false)}
          />
        )}
        {slide.imageUrl && showFullBleed && (
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: themeColor(theme.background),
              opacity: theme.overlay,
            }}
          />
        )}
        {slide.imageUrl && theme.layout === 'text-heavy' && (
          <img
            src={slide.imageUrl}
            alt=""
            className="absolute inset-y-0 right-0 h-full w-[34%] object-cover"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageLoaded(false)}
          />
        )}
        {slide.imageUrl && theme.layout === 'bullet-points' && (
          <img
            src={slide.imageUrl}
            alt=""
            className={cn(
              'absolute rounded-md object-cover',
              isFullscreen
                ? 'right-16 bottom-16 h-48 w-72'
                : 'right-4 bottom-4 h-20 w-32',
            )}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageLoaded(false)}
          />
        )}

        <div
          className={cn(
            'relative z-10 flex h-full flex-col',
            theme.layout === 'visual' ? 'justify-end' : 'justify-center',
            theme.layout === 'text-heavy' || theme.layout === 'bullet-points'
              ? 'w-[66%]'
              : 'w-full',
            isFullscreen ? 'p-12 md:p-16' : 'p-6 md:p-8',
          )}
        >
          <div
            className="mb-3 h-1 w-10 rounded-full"
            style={{ backgroundColor: themeColor(theme.accent) }}
          />
          <h2
            className="mb-3 font-semibold leading-tight"
            style={{ fontSize: titleSize }}
          >
            {slide.title}
          </h2>
          <div className={cn(theme.layout === 'visual' && 'line-clamp-3')}>
            <SlideBody
              content={slide.content}
              theme={theme}
              fontSize={bodySize}
            />
          </div>
        </div>
      </div>
      {!isFullscreen && (userNotes || attribution) && (
        <div
          className="space-y-1 border-t px-4 py-3 text-xs"
          style={{
            borderColor: theme.light
              ? 'rgba(0,0,0,0.08)'
              : 'rgba(255,255,255,0.12)',
            color: themeColor(theme.muted),
          }}
        >
          {userNotes && (
            <p>
              <span className="font-medium">Speaker notes:</span> {userNotes}
            </p>
          )}
          {attribution && <p>{attribution}</p>}
        </div>
      )}
    </div>
  )
}
