import { createServerFn } from '@tanstack/react-start'

import { prisma } from '#/lib/db'
import { authFnMiddleware } from '#/middleware/auth'

import { presentationIdInputSchema } from '../types/schemas'
import type { PresentationListItem } from '../types/presentation.types'

function userIdFromContext(context: { session: { user: { id: string } } }) {
  const userId = context.session.user.id
  if (!userId) throw new Error('Unauthorized')
  return userId
}

export const listPresentations = createServerFn({ method: 'GET' })
  .middleware([authFnMiddleware])
  .handler(async ({ context }): Promise<PresentationListItem[]> => {
    const userId = userIdFromContext(context)
    const rows = await prisma.presentation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        slideCount: true,
        style: true,
        tone: true,
        status: true,
        updatedAt: true,
        slides: {
          orderBy: { order: 'asc' },
          take: 1,
          select: { imageUrl: true },
        },
      },
    })

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      slideCount: row.slideCount,
      style: row.style,
      tone: row.tone,
      status: row.status,
      updatedAt: row.updatedAt,
      coverImageUrl: row.slides[0]?.imageUrl ?? null,
    }))
  })

export const getPresentation = createServerFn({ method: 'GET' })
  .middleware([authFnMiddleware])
  .inputValidator((data: unknown) => presentationIdInputSchema.parse(data))
  .handler(async ({ data, context }) => {
    const userId = userIdFromContext(context)
    const row = await prisma.presentation.findFirst({
      where: { id: data.id, userId },
    })
    if (!row) throw new Error('Not found')
    return row
  })

export const getPresentationWithSlides = createServerFn({ method: 'GET' })
  .middleware([authFnMiddleware])
  .inputValidator((data: unknown) => presentationIdInputSchema.parse(data))
  .handler(async ({ data, context }) => {
    const userId = userIdFromContext(context)
    const row = await prisma.presentation.findFirst({
      where: { id: data.id, userId },
      include: {
        slides: {
          orderBy: { order: 'asc' },
        },
      },
    })
    if (!row) throw new Error('Not found')
    return row
  })
