import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import {
  parseImageAttributionFromNotes,
  splitSlideNotes,
} from '#/integrations/wikimedia'
import { Button } from '#/components/ui/button'
import { Label } from '#/components/ui/label'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'
import { updateSlide } from '#/features/presentations/actions/presentation-mutations'
import { presentationQueryKeys } from '#/features/presentations/hooks/query-keys'

type SlideEditorProps = {
  presentationId: string
  disabled?: boolean
  slide: {
    id: string
    title: string
    content: string
    notes?: string | null
    updatedAt: Date | string
  }
  onDirtyChange?: (dirty: boolean) => void
}

function stampOf(slide: SlideEditorProps['slide']) {
  const updated =
    slide.updatedAt instanceof Date
      ? slide.updatedAt.toISOString()
      : String(slide.updatedAt)
  return `${slide.id}:${updated}`
}

export function SlideEditor({
  presentationId,
  slide,
  disabled,
  onDirtyChange,
}: SlideEditorProps) {
  const queryClient = useQueryClient()
  const onDirtyChangeRef = useRef(onDirtyChange)
  onDirtyChangeRef.current = onDirtyChange

  const [title, setTitle] = useState(slide.title)
  const [content, setContent] = useState(slide.content)
  const [notes, setNotes] = useState(
    () => splitSlideNotes(slide.notes).userNotes,
  )
  const [dirty, setDirty] = useState(false)
  const dirtyRef = useRef(false)
  const stamp = stampOf(slide)
  const credit = parseImageAttributionFromNotes(slide.notes)

  const setDirtyValue = (value: boolean) => {
    dirtyRef.current = value
    setDirty(value)
    onDirtyChangeRef.current?.(value)
  }

  useEffect(() => {
    if (dirtyRef.current) return
    const split = splitSlideNotes(slide.notes)
    setTitle(slide.title)
    setContent(slide.content)
    setNotes(split.userNotes)
    setDirty(false)
    onDirtyChangeRef.current?.(false)
  }, [stamp, slide.title, slide.content, slide.notes])

  const saveMut = useMutation({
    mutationFn: () =>
      updateSlide({
        data: {
          id: slide.id,
          title: title.trim(),
          content: content.trim(),
          notes: notes.trim(),
        },
      }),
    onSuccess: () => {
      toast.success('Slide saved')
      setDirtyValue(false)
      queryClient.invalidateQueries({
        queryKey: presentationQueryKeys.detail(presentationId),
      })
      queryClient.invalidateQueries({ queryKey: presentationQueryKeys.list() })
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : 'Could not save slide',
      )
    },
  })

  const discard = () => {
    const split = splitSlideNotes(slide.notes)
    setTitle(slide.title)
    setContent(slide.content)
    setNotes(split.userNotes)
    setDirtyValue(false)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium">Edit slide</h2>
        {dirty && (
          <span className="text-xs text-muted-foreground">Unsaved</span>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="slide-title">Title</Label>
        <Input
          id="slide-title"
          value={title}
          disabled={disabled || saveMut.isPending}
          onChange={(event) => {
            setTitle(event.target.value)
            setDirtyValue(true)
          }}
          className="h-10 rounded-xl border-border/50 bg-background/50"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="slide-content">Content</Label>
        <Textarea
          id="slide-content"
          value={content}
          disabled={disabled || saveMut.isPending}
          onChange={(event) => {
            setContent(event.target.value)
            setDirtyValue(true)
          }}
          className="min-h-[140px] resize-y rounded-xl border-border/50 bg-background/50 text-sm"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="slide-notes">Speaker notes</Label>
        <Textarea
          id="slide-notes"
          value={notes}
          disabled={disabled || saveMut.isPending}
          onChange={(event) => {
            setNotes(event.target.value)
            setDirtyValue(true)
          }}
          className="min-h-[88px] resize-y rounded-xl border-border/50 bg-background/50 text-sm"
        />
      </div>
      {credit && (
        <p className="text-xs text-muted-foreground">
          Image credit stays on the slide: {credit}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          className="rounded-xl"
          disabled={
            disabled ||
            saveMut.isPending ||
            !dirty ||
            !title.trim() ||
            !content.trim()
          }
          onClick={() => saveMut.mutate()}
        >
          {saveMut.isPending ? 'Saving…' : 'Save slide'}
        </Button>
        {dirty && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="rounded-xl"
            disabled={disabled || saveMut.isPending}
            onClick={discard}
          >
            Discard
          </Button>
        )}
      </div>
    </div>
  )
}
