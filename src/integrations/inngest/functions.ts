import { Output, generateText } from 'ai'
import { google } from '@ai-sdk/google'
import { z } from 'zod'

import {
  formatImageAttributionNote,
  getFreePptImageWithoutKey,
} from '#/integrations/wikimedia'
import { prisma } from '#/lib/db'

import { inngest } from './client'

const IMAGE_FETCH_CONCURRENCY = 3

async function mapWithConcurrency<T, TResult>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<TResult>,
): Promise<TResult[]> {
  const results: TResult[] = new Array(items.length)
  let nextIndex = 0

  async function worker() {
    while (nextIndex < items.length) {
      const current = nextIndex++
      results[current] = await fn(items[current], current)
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => worker(),
  )
  await Promise.all(workers)
  return results
}

const slideSchema = z.object({
  title: z.string().describe('Slide title'),
  content: z.string().describe('Main content / bullet points for the slide'),
  notes: z.string().optional().describe('Speaker notes'),
  imagePrompt: z
    .string()
    .describe(
      'A concise Wikimedia Commons search query for a relevant photo (concrete nouns, professional context, e.g. "office safety training workplace")',
    ),
})

type GeneratedSlide = z.infer<typeof slideSchema>

async function markPresentationFailed(presentationId: string | undefined) {
  if (!presentationId) return
  await prisma.presentation.updateMany({
    where: { id: presentationId, status: 'GENERATING' },
    data: { status: 'FAILED' },
  })
}

export const generatePresentation = inngest.createFunction(
  {
    id: 'generate-presentation',
    retries: 2,
    triggers: [{ event: 'presentation/generate' }],
    onFailure: async ({ event }) => {
      const presentationId = event.data.event.data?.presentationId as
        | string
        | undefined
      await markPresentationFailed(presentationId)
    },
  },
  async ({ event, step }) => {
    const { presentationId } = event.data as { presentationId: string }

    const presentation = await step.run('fetch-presentation', async () => {
      const row = await prisma.presentation.findUnique({
        where: { id: presentationId },
      })
      if (!row) throw new Error('Presentation not found')
      return row
    })

    await step.run('mark-generating', async () => {
      await prisma.presentation.update({
        where: { id: presentationId },
        data: { status: 'GENERATING' },
      })
    })

    const { slides } = await step.run('generate-slides-content', async () => {
      const slidesResponseSchema = z.object({
        slides: z.array(slideSchema).length(presentation.slideCount),
      })

      const systemPrompt = `You are an expert presentation designer. Given a user's content/prompt, create a compelling presentation.

Style: ${presentation.style}
Tone: ${presentation.tone}
Layout preference: ${presentation.layout}
Number of slides requested: ${presentation.slideCount}

Guidelines:
- Create exactly ${presentation.slideCount} slides
- First slide should be a title slide
- Last slide should be a summary or call-to-action
- Keep content concise and impactful
- For imagePrompt, write a short Wikimedia Commons photo search phrase with concrete nouns that match the slide topic
`

      const result = await generateText({
        model: google('gemini-2.5-flash'),
        output: Output.object({ schema: slidesResponseSchema }),
        system: systemPrompt,
        prompt: presentation.prompt,
      })

      return result.output
    })

    const slidesWithImages = await step.run('fetch-slide-images', async () => {
      return mapWithConcurrency(
        slides as GeneratedSlide[],
        IMAGE_FETCH_CONCURRENCY,
        async (slide, index) => {
          let image = null
          try {
            image = await getFreePptImageWithoutKey(slide.imagePrompt)
          } catch {
            image = null
          }

          const attributionNote = image
            ? formatImageAttributionNote(image)
            : null
          const notes = [slide.notes, attributionNote]
            .filter(Boolean)
            .join('\n\n')

          return {
            order: index,
            title: slide.title,
            content: slide.content,
            notes: notes || null,
            imagePrompt: slide.imagePrompt,
            imageUrl: image?.imageUrl ?? null,
          }
        },
      )
    })

    await step.run('replace-slides', async () => {
      await prisma.$transaction([
        prisma.slide.deleteMany({ where: { presentationId } }),
        prisma.slide.createMany({
          data: slidesWithImages.map((slide) => ({
            presentationId,
            order: slide.order,
            title: slide.title,
            content: slide.content,
            notes: slide.notes,
            imagePrompt: slide.imagePrompt,
            imageUrl: slide.imageUrl,
          })),
        }),
      ])
    })

    await step.run('mark-completed', async () => {
      await prisma.presentation.update({
        where: { id: presentationId },
        data: { status: 'COMPLETED' },
      })
    })

    return { success: true, slideCount: slides.length }
  },
)
