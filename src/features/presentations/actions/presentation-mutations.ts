import { createServerFn } from '@tanstack/react-start'

import { prisma } from '#/lib/db'
import { inngest } from '#/integrations/inngest/client'
import { joinSlideNotes, splitSlideNotes } from '#/integrations/wikimedia'
import { authFnMiddleware } from '#/middleware/auth'

import { deriveTitle } from '#/features/presentations/lib/server-helpers'
import {
  createPresentationInputSchema,
  presentationIdInputSchema,
  updatePresentationInputSchema,
  updateSlideInputSchema,
} from '#/features/presentations/types/schemas'

function userIdFromContext(context: { session: { user: { id: string } } }) {
  const userId = context.session.user.id
  if (!userId) throw new Error('Unauthorized')
  return userId
}

export const createPresentation = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => createPresentationInputSchema.parse(data))
  .middleware([authFnMiddleware])
  .handler(async ({ data, context }) => {
    const userId = userIdFromContext(context)
    const presentation = await prisma.presentation.create({
      data: {
        userId,
        title: deriveTitle(data.prompt),
        prompt: data.prompt,
        slideCount: data.slideCount,
        style: data.style,
        tone: data.tone,
        layout: data.layout,
        status: 'GENERATING',
      },
    })

    await inngest.send({
      name: 'presentation/generate',
      data: { presentationId: presentation.id },
    })

    return presentation
  })

export const updatePresentation = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => updatePresentationInputSchema.parse(data))
  .middleware([authFnMiddleware])
  .handler(async ({ data, context }) => {
    const userId = userIdFromContext(context)
    const { id, ...patch } = data
    const existing = await prisma.presentation.findFirst({
      where: { id, userId },
      select: { id: true },
    })
    if (!existing) throw new Error('Not found')
    return prisma.presentation.update({
      where: { id },
      data: patch,
    })
  })

export const deletePresentation = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => presentationIdInputSchema.parse(data))
  .middleware([authFnMiddleware])
  .handler(async ({ data, context }) => {
    const userId = userIdFromContext(context)
    const existing = await prisma.presentation.findFirst({
      where: { id: data.id, userId },
      select: { id: true },
    })
    if (!existing) throw new Error('Not found')
    await prisma.presentation.delete({ where: { id: data.id } })
    return { ok: true as const }
  })

export const regeneratePresentation = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => presentationIdInputSchema.parse(data))
  .middleware([authFnMiddleware])
  .handler(async ({ data, context }) => {
    const userId = userIdFromContext(context)
    const existing = await prisma.presentation.findFirst({
      where: { id: data.id, userId },
      select: { id: true },
    })
    if (!existing) throw new Error('Not found')

    await prisma.presentation.update({
      where: { id: data.id },
      data: { status: 'GENERATING' },
    })

    await inngest.send({
      name: 'presentation/generate',
      data: { presentationId: data.id },
    })

    return { ok: true as const, id: data.id }
  })

export const updateSlide = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => updateSlideInputSchema.parse(data))
  .middleware([authFnMiddleware])
  .handler(async ({ data, context }) => {
    const userId = userIdFromContext(context)
    const slide = await prisma.slide.findFirst({
      where: { id: data.id, presentation: { userId } },
      select: {
        id: true,
        notes: true,
        presentationId: true,
        presentation: { select: { status: true } },
      },
    })
    if (!slide) throw new Error('Not found')
    if (slide.presentation.status === 'GENERATING') {
      throw new Error('Cannot edit slides while generation is in progress')
    }

    const { attributionLine } = splitSlideNotes(slide.notes)
    const notes = joinSlideNotes(data.notes, attributionLine)

    const [updated] = await prisma.$transaction([
      prisma.slide.update({
        where: { id: slide.id },
        data: {
          title: data.title,
          content: data.content,
          notes,
        },
      }),
      prisma.presentation.update({
        where: { id: slide.presentationId },
        data: { updatedAt: new Date() },
      }),
    ])

    return updated
  })
