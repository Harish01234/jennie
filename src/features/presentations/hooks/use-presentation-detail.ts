import { useMemo, useState } from 'react'
import type { SetStateAction } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import type {
  SlideLayout,
  SlideStyle,
  SlideTone,
} from '#/features/presentations/constant/presentation-options'
import {
  parseSlideLayout,
  parseSlideStyle,
  parseSlideTone,
} from '#/features/presentations/lib/presentation-theme'
import { presentationQueryKeys } from './query-keys'
import { getPresentationWithSlides } from '#/features/presentations/api/presentation-queries'
import {
  deletePresentation,
  regeneratePresentation,
  updatePresentation,
} from '../actions/presentation-mutations'

type SettingsForm = {
  title: string
  prompt: string
  slideCount: number
  style: SlideStyle
  tone: SlideTone
  layout: SlideLayout
}

type UpdateOptions = { quiet?: boolean }

const INITIAL_FORM: SettingsForm = {
  title: '',
  prompt: '',
  slideCount: 8,
  style: 'minimal',
  tone: 'formal',
  layout: 'balanced',
}

function toSettingsForm(data: {
  title: string
  prompt: string
  slideCount: number
  style: string
  tone: string
  layout: string
}): SettingsForm {
  return {
    title: data.title,
    prompt: data.prompt,
    slideCount: data.slideCount,
    style: parseSlideStyle(data.style),
    tone: parseSlideTone(data.tone),
    layout: parseSlideLayout(data.layout),
  }
}

function updatedStamp(value: Date | string) {
  return new Date(value).toISOString()
}

export function usePresentationDetail(
  presentationId: string,
  opts?: {
    onDeleted?: () => void
  },
) {
  const queryClient = useQueryClient()
  const [settingsDirty, setSettingsDirty] = useState(false)
  const [appliedStamp, setAppliedStamp] = useState<string | null>(null)

  const query = useQuery({
    queryKey: presentationQueryKeys.detail(presentationId),
    queryFn: () => getPresentationWithSlides({ data: { id: presentationId } }),
    refetchInterval: (q) =>
      q.state.data?.status === 'GENERATING' ? 3000 : false,
  })

  const [form, setFormState] = useState<SettingsForm>(INITIAL_FORM)
  const serverStamp = query.data
    ? `${query.data.id}:${updatedStamp(query.data.updatedAt)}`
    : null

  if (
    query.data &&
    serverStamp &&
    serverStamp !== appliedStamp &&
    !settingsDirty
  ) {
    setAppliedStamp(serverStamp)
    setFormState(toSettingsForm(query.data))
  }

  const setForm = (updater: SetStateAction<SettingsForm>) => {
    setSettingsDirty(true)
    setFormState(updater)
  }

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: presentationQueryKeys.list() })
    queryClient.invalidateQueries({
      queryKey: presentationQueryKeys.detail(presentationId),
    })
  }

  const updateMut = useMutation({
    mutationFn: async (options?: UpdateOptions) => {
      await updatePresentation({
        data: {
          id: presentationId,
          title: form.title,
          prompt: form.prompt,
          slideCount: form.slideCount,
          style: form.style,
          tone: form.tone,
          layout: form.layout,
        },
      })
      return options
    },
    onSuccess: (options) => {
      setSettingsDirty(false)
      if (!options?.quiet) toast.success('Presentation saved')
      invalidate()
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Could not save')
    },
  })

  const regenerateMut = useMutation({
    mutationFn: () => regeneratePresentation({ data: { id: presentationId } }),
    onSuccess: () => {
      toast.success('Regenerating slides…')
      queryClient.invalidateQueries({
        queryKey: presentationQueryKeys.detail(presentationId),
      })
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : 'Could not regenerate',
      )
    },
  })

  const deleteMut = useMutation({
    mutationFn: () => deletePresentation({ data: { id: presentationId } }),
    onSuccess: () => {
      toast.success('Presentation deleted')
      queryClient.invalidateQueries({ queryKey: presentationQueryKeys.list() })
      queryClient.removeQueries({
        queryKey: presentationQueryKeys.detail(presentationId),
      })
      opts?.onDeleted?.()
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Could not delete')
    },
  })

  const slides = query.data?.slides ?? []
  const isGenerating = query.data?.status === 'GENERATING'

  const updatedLabel = useMemo(() => {
    if (!query.data?.updatedAt) return ''
    return new Date(query.data.updatedAt).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }, [query.data?.updatedAt])

  return {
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
  }
}
