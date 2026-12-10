import {
  LAYOUT_OPTIONS,
  SLIDE_STYLES,
  TONE_OPTIONS,
  presentationThumbnailUrl,
  useFullscreen,
  usePresentationDetail,
} from '#/features/presentations/index'
import { GenerationStatus } from '#/features/presentations/components/generation-status'
import { SlideCard } from '#/features/presentations/components/slide-card'
import { SlideEditor } from '#/features/presentations/components/slide-editor'
import { SlidePreview } from '#/features/presentations/components/slide-preview'
import { SlideshowModal } from '#/features/presentations/components/slideshow-modal'
import { exportToPptx } from '#/features/presentations/lib/export-pptx'
import { resolvePresentationTheme } from '#/features/presentations/lib/presentation-theme'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '#/components/ui/alert-dialog'
import { Button } from '#/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Skeleton } from '#/components/ui/skeleton'
import { Slider } from '#/components/ui/slider'
import { Textarea } from '#/components/ui/textarea'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Maximize,
  Play,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'

export const Route = createFileRoute('/presentations/$presentationId')({
  component: PresentationDetailPage,
})

function PresentationDetailPage() {
  const { presentationId } = Route.useParams()
  const navigate = useNavigate()
  const [activeSlideIndex, setActiveSlideIndex] = useState(0)
  const [slideDirty, setSlideDirty] = useState(false)
  const [showSlideshow, setShowSlideshow] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  const {
    query,
    slides,
    isGenerating,
    updatedLabel,
    form,
    setForm,
    settingsDirty,
    updateMut,
    regenerateMut,
    deleteMut,
  } = usePresentationDetail(presentationId, {
    onDeleted: () => navigate({ to: '/' }),
  })

  const { isFullscreen, toggleFullscreen } = useFullscreen(
    'slide-preview-container',
  )

  useEffect(() => {
    if (isGenerating) setSlideDirty(false)
  }, [isGenerating])

  useEffect(() => {
    if (slides.length === 0) {
      setActiveSlideIndex(0)
      return
    }
    if (activeSlideIndex > slides.length - 1) setActiveSlideIndex(0)
  }, [activeSlideIndex, slides.length])

  const selectSlide = (index: number) => {
    if (slideDirty && index !== activeSlideIndex) {
      toast.error('Save or discard slide edits before switching')
      return
    }
    setActiveSlideIndex(index)
  }

  const handleRegenerate = async () => {
    if (slideDirty) {
      toast.error('Save or discard slide edits before regenerating')
      return
    }
    try {
      if (settingsDirty) {
        if (!form.title.trim() || !form.prompt.trim()) {
          toast.error('Add a title and prompt before regenerating')
          return
        }
        await updateMut.mutateAsync({ quiet: true })
      }
      regenerateMut.mutate()
    } catch {
      // The save mutation reports its own error.
    }
  }

  const handleExportPptx = useCallback(async () => {
    const data = query.data
    if (!data || slides.length === 0 || data.status === 'GENERATING') return

    setIsExporting(true)
    try {
      const filename = await exportToPptx({
        title: data.title,
        style: data.style,
        tone: data.tone,
        layout: data.layout,
        slides,
      })
      toast.success(`Exported as ${filename}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Export failed')
    } finally {
      setIsExporting(false)
    }
  }, [query.data, slides])

  if (query.isPending) {
    return (
      <div className="space-y-6 py-2">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-8 w-24 rounded-xl" />
          <Skeleton className="h-5 w-40" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)_20rem]">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="aspect-video w-full rounded-2xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    )
  }

  if (query.isError) {
    const error = query.error
    return (
      <Empty className="min-h-[60vh] border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertTriangle />
          </EmptyMedia>
          <EmptyTitle>Couldn&apos;t load presentation</EmptyTitle>
          <EmptyDescription>
            {error instanceof Error ? error.message : 'Something went wrong'}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild variant="outline" className="gap-1 rounded-xl">
            <Link to="/">
              <ArrowLeft className="size-4" />
              Back home
            </Link>
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  const data = query.data
  const theme = resolvePresentationTheme(data)
  const activeSlide = slides.at(activeSlideIndex)
  const cover = slides[0]?.imageUrl ?? presentationThumbnailUrl(data.id)
  const busy = isGenerating || regenerateMut.isPending || updateMut.isPending

  return (
    <div className="space-y-6 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="gap-1 rounded-xl"
          >
            <Link to="/">
              <ArrowLeft className="size-4" />
              Home
            </Link>
          </Button>
          <GenerationStatus status={data.status} />
        </div>
        <span className="text-sm text-muted-foreground">
          Updated {updatedLabel}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <img
          src={cover}
          alt=""
          width={56}
          height={56}
          className="size-14 rounded-xl border border-border/50 bg-muted object-cover"
        />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold">{data.title}</h1>
          <p className="text-sm text-muted-foreground">
            {slides.length} {slides.length === 1 ? 'slide' : 'slides'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1 rounded-xl"
            disabled={slides.length === 0 || isGenerating}
            onClick={() => setShowSlideshow(true)}
          >
            <Play className="size-4" />
            <span className="hidden sm:inline">Slideshow</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1 rounded-xl"
            onClick={handleExportPptx}
            disabled={isExporting || slides.length === 0 || isGenerating}
          >
            <Download className="size-4" />
            <span className="hidden sm:inline">
              {isExporting ? 'Exporting…' : 'Export'}
            </span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1 rounded-xl"
            disabled={busy}
            onClick={() => void handleRegenerate()}
          >
            <RefreshCw
              className={`size-4 ${isGenerating ? 'animate-spin' : ''}`}
            />
            <span className="hidden sm:inline">
              {isGenerating ? 'Generating…' : 'Regenerate'}
            </span>
          </Button>
        </div>
      </div>

      {isGenerating && slides.length > 0 && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm"
        >
          <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-primary" />
          <div>
            <p className="font-medium">Generating a new deck</p>
            <p className="text-muted-foreground">
              Current slides stay until the new version is ready.
            </p>
          </div>
        </div>
      )}

      {data.status === 'FAILED' && slides.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div>
              <p className="text-sm font-medium">Generation failed</p>
              <p className="text-sm text-muted-foreground">
                The previous slides are still here. You can edit them or try
                again.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl"
            disabled={busy}
            onClick={() => void handleRegenerate()}
          >
            Try again
          </Button>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[15.5rem_minmax(0,1fr)_22rem]">
        {slides.length > 0 && (
          <aside className="min-w-0 lg:sticky lg:top-20">
            <h2 className="px-1 pb-3 text-sm font-medium text-muted-foreground">
              Slides
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-1 lg:block lg:max-h-[calc(100vh-8rem)] lg:space-y-3 lg:overflow-y-auto lg:pr-1">
              {slides.map((slide, index) => (
                <div key={slide.id} className="w-56 shrink-0 lg:w-auto">
                  <SlideCard
                    slide={slide}
                    isActive={index === activeSlideIndex}
                    onClick={() => selectSlide(index)}
                  />
                </div>
              ))}
            </div>
          </aside>
        )}

        <div className="min-w-0 space-y-3">
          {activeSlide && (
            <>
              <div id="slide-preview-container" className="group relative">
                <SlidePreview
                  slide={activeSlide}
                  theme={theme}
                  isFullscreen={isFullscreen}
                />
                <Button
                  variant="secondary"
                  size="icon"
                  className={`absolute top-3 right-3 rounded-lg ${
                    isFullscreen
                      ? 'opacity-100'
                      : 'opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100'
                  }`}
                  onClick={toggleFullscreen}
                  aria-label={
                    isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
                  }
                >
                  <Maximize className="size-4" />
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1 rounded-xl"
                  disabled={activeSlideIndex === 0}
                  onClick={() => selectSlide(Math.max(0, activeSlideIndex - 1))}
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  {activeSlideIndex + 1} / {slides.length}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1 rounded-xl"
                  disabled={activeSlideIndex >= slides.length - 1}
                  onClick={() =>
                    selectSlide(
                      Math.min(slides.length - 1, activeSlideIndex + 1),
                    )
                  }
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </>
          )}

          {slides.length === 0 && isGenerating && (
            <div
              className="rounded-2xl border border-border/60 p-12 text-center"
              role="status"
            >
              <RefreshCw className="mx-auto mb-4 size-8 animate-spin text-primary" />
              <p className="text-muted-foreground">
                Generating your presentation…
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                This may take a minute
              </p>
            </div>
          )}

          {slides.length === 0 && !isGenerating && (
            <Empty className="rounded-2xl border border-border/60">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  {data.status === 'FAILED' ? (
                    <AlertTriangle className="text-destructive" />
                  ) : (
                    <RefreshCw />
                  )}
                </EmptyMedia>
                <EmptyTitle>
                  {data.status === 'FAILED'
                    ? 'Generation failed'
                    : 'No slides yet'}
                </EmptyTitle>
                <EmptyDescription>
                  {data.status === 'FAILED'
                    ? 'Something went wrong while generating your slides. You can try again.'
                    : 'Generate slides from your prompt to get started.'}
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  className="gap-2 rounded-xl"
                  onClick={() => void handleRegenerate()}
                  disabled={busy}
                >
                  <RefreshCw className="size-4" />
                  {data.status === 'FAILED' ? 'Try again' : 'Generate slides'}
                </Button>
              </EmptyContent>
            </Empty>
          )}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-20 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-1">
          {activeSlide && (
            <section className="rounded-2xl border border-border/60 p-4">
              <SlideEditor
                key={activeSlide.id}
                presentationId={presentationId}
                slide={activeSlide}
                disabled={isGenerating}
                onDirtyChange={setSlideDirty}
              />
            </section>
          )}

          <section className="space-y-4 rounded-2xl border border-border/60 p-4">
            <div>
              <h2 className="text-sm font-medium">Deck settings</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Save to update the preview and export. Regenerate saves these
                settings, then builds a new deck.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pres-title">Title</Label>
              <Input
                id="pres-title"
                value={form.title}
                disabled={isGenerating}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                className="h-10 rounded-xl border-border/50 bg-background/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pres-prompt">Prompt</Label>
              <Textarea
                id="pres-prompt"
                value={form.prompt}
                disabled={isGenerating}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    prompt: event.target.value,
                  }))
                }
                className="min-h-[120px] resize-y rounded-xl border-border/50 bg-background/50 text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pres-count">Slides: {form.slideCount}</Label>
              <Slider
                id="pres-count"
                value={[form.slideCount]}
                disabled={isGenerating}
                onValueChange={([value]) =>
                  setForm((current) => ({ ...current, slideCount: value }))
                }
                min={3}
                max={20}
                step={1}
              />
            </div>
            <div className="space-y-2">
              <Label>Style</Label>
              <Select
                value={form.style}
                disabled={isGenerating}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    style: value as (typeof SLIDE_STYLES)[number]['value'],
                  }))
                }
              >
                <SelectTrigger className="rounded-xl border-border/50 bg-background/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SLIDE_STYLES.map((style) => (
                    <SelectItem key={style.value} value={style.value}>
                      {style.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tone</Label>
              <Select
                value={form.tone}
                disabled={isGenerating}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    tone: value as (typeof TONE_OPTIONS)[number]['value'],
                  }))
                }
              >
                <SelectTrigger className="rounded-xl border-border/50 bg-background/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TONE_OPTIONS.map((tone) => (
                    <SelectItem key={tone.value} value={tone.value}>
                      {tone.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Layout</Label>
              <Select
                value={form.layout}
                disabled={isGenerating}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    layout: value as (typeof LAYOUT_OPTIONS)[number]['value'],
                  }))
                }
              >
                <SelectTrigger className="rounded-xl border-border/50 bg-background/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LAYOUT_OPTIONS.map((layout) => (
                    <SelectItem key={layout.value} value={layout.value}>
                      {layout.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {settingsDirty && (
              <p className="text-xs text-muted-foreground">
                Unsaved deck settings
              </p>
            )}
            <div className="flex flex-wrap justify-between gap-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="gap-2 rounded-xl"
                    disabled={deleteMut.isPending || isGenerating}
                  >
                    <Trash2 className="size-4" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete presentation?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently deletes the presentation and all of its
                      slides.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-xl">
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={() => deleteMut.mutate()}
                    >
                      {deleteMut.isPending ? 'Deleting…' : 'Delete'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button
                type="button"
                size="sm"
                className="gap-2 rounded-xl"
                disabled={
                  updateMut.isPending ||
                  isGenerating ||
                  !settingsDirty ||
                  !form.title.trim() ||
                  !form.prompt.trim()
                }
                onClick={() => updateMut.mutate({})}
              >
                <Save className="size-4" />
                {updateMut.isPending ? 'Saving…' : 'Save settings'}
              </Button>
            </div>
          </section>
        </aside>
      </div>

      {showSlideshow && slides.length > 0 && (
        <SlideshowModal
          slides={slides}
          theme={theme}
          initialIndex={activeSlideIndex}
          onClose={() => setShowSlideshow(false)}
        />
      )}
    </div>
  )
}
