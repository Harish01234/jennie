import { AlertTriangle, FileText } from 'lucide-react'

import { Button } from '#/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty'
import { Skeleton } from '#/components/ui/skeleton'

import type { PresentationListItem } from '../types/presentation.types'

import { PresentationCard } from './presentation-card'

type PresentationListSectionProps = {
  presentations: PresentationListItem[]
  isPending: boolean
  isError: boolean
  onRetry: () => void
}

function PresentationCardSkeleton() {
  return (
    <div className="glass flex gap-4 rounded-xl border border-border/50 p-4">
      <Skeleton className="size-[72px] shrink-0 rounded-xl" />
      <div className="flex-1 space-y-2 py-1">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/5" />
      </div>
    </div>
  )
}

export function PresentationListSection({
  presentations,
  isPending,
  isError,
  onRetry,
}: PresentationListSectionProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-foreground">
          Your presentations
        </h2>
        {!isPending && !isError && presentations.length > 0 && (
          <span className="text-sm text-muted-foreground">
            {presentations.length}{' '}
            {presentations.length === 1 ? 'deck' : 'decks'}
          </span>
        )}
      </div>

      {isPending ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <li key={index}>
              <PresentationCardSkeleton />
            </li>
          ))}
        </ul>
      ) : isError ? (
        <Empty className="glass rounded-2xl py-10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <AlertTriangle />
            </EmptyMedia>
            <EmptyTitle>Couldn&apos;t load presentations</EmptyTitle>
            <EmptyDescription>
              The list failed to load. Your decks are still saved.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={onRetry}
            >
              Try again
            </Button>
          </EmptyContent>
        </Empty>
      ) : presentations.length === 0 ? (
        <Empty className="glass rounded-2xl py-10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileText />
            </EmptyMedia>
            <EmptyTitle>No presentations yet</EmptyTitle>
            <EmptyDescription>
              Use the form above to create your first deck.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {presentations.map((presentation) => (
            <li key={presentation.id}>
              <PresentationCard presentation={presentation} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
