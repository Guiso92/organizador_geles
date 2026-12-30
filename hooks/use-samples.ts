'use client'

import { useLocalJson } from '@/hooks/use-local-json'
import { STORAGE_KEYS } from '@/lib/config/defaults'
import { conUid } from '@/lib/samples/uid'
import type { WorkSample } from '@/lib/types'

export function useSamples() {
  const { value: samples, setValue: saveSamples, ready } = useLocalJson<WorkSample[]>(
    STORAGE_KEYS.samples,
    [],
    conUid,
  )

  return { samples, ready, saveSamples }
}
