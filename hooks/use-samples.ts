'use client'

import { useCallback } from 'react'
import { useLocalJson } from '@/hooks/use-local-json'
import { STORAGE_KEYS } from '@/lib/config/defaults'
import type { WorkSample } from '@/lib/types'

export function useSamples() {
  const { value: samples, setValue: setSamples, ready } = useLocalJson<WorkSample[]>(STORAGE_KEYS.samples, [])

  const saveSamples = useCallback(
    async (next: WorkSample[]) => {
      setSamples(next)
      return { samples: next }
    },
    [setSamples],
  )

  return { samples, ready, saveSamples }
}
