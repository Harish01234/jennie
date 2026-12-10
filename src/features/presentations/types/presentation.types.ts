export type { PresentationModel as Presentation } from '#/generated/prisma/models/Presentation'

export type PresentationListItem = {
  id: string
  title: string
  slideCount: number
  style: string
  tone: string
  status: 'DRAFT' | 'GENERATING' | 'COMPLETED' | 'FAILED'
  updatedAt: Date | string
  coverImageUrl: string | null
}
