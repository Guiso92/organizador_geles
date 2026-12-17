'use client'

import { useCallback } from 'react'
import useSWR from 'swr'
import { fetchSession, putSamples } from '@/lib/api/samples'
import type { WorkSample } from '@/lib/types'

export function useSamples() {
  const { data, error, isLoading, mutate } = useSWR('/api/samples', fetchSession)
  const samples = data?.samples ?? []

  const saveSamples = useCallback(
    async (next: WorkSample[]) => {
      const result = await putSamples(next)
      await mutate(result, false)
      return result
    },
    [mutate],
  )

  return { samples, error, isLoading, saveSamples, mutate }
}
