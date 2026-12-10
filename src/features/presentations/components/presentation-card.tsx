import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { GenerationStatus } from '#/features/presentations/components/generation-status'
import { presentationThumbnailUrl } from '#/features/presentations/utills/thumbnail-url'

import type { PresentationListItem } from '../types/presentation.types'

type PresentationCardProps = {
  presentation: PresentationListItem
}

export function PresentationCard({ presentation: p }: PresentationCardProps) {
  const updated = new Date(p.updatedAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const fallback = presentationThumbnailUrl(p.id)
  const [src, setSrc] = useState(p.coverImageUrl ?? fallback)

  useEffect(() => {
    setSrc(p.coverImageUrl ?? fallback)
  }, [fallback, p.coverImageUrl])

  return (
    <Link
      to="/presentations/$presentationId"
      params={{ presentationId: p.id }}
      className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <Card className="glass h-full overflow-hidden border-border/50 py-0 transition-colors hover:border-primary/40">
        <div className="flex gap-4 p-4">
          <img
            src={src}
            alt=""
            width={72}
            height={72}
            className="size-[72px] shrink-0 rounded-xl border border-border/50 bg-muted object-cover"
            onError={() => setSrc(fallback)}
          />
          <CardHeader className="min-w-0 flex-1 gap-1 p-0">
            <CardTitle className="line-clamp-2 text-base">{p.title}</CardTitle>
            <CardDescription className="line-clamp-2">
              {p.slideCount} slides · {p.style} · {p.tone}
            </CardDescription>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <GenerationStatus status={p.status} />
              <p className="text-xs text-muted-foreground">Updated {updated}</p>
            </div>
          </CardHeader>
        </div>
      </Card>
    </Link>
  )
}
