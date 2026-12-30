'use client'

import { useCallback, useEffect, useState } from 'react'
import { loadJson, saveJson } from '@/lib/config/storage'

export function useLocalJson<T>(key: string, fallback: T, normalize?: (value: T) => T) {
  const [value, setValue] = useState<T>(fallback)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const stored = loadJson(key, fallback)
    const loaded = normalize ? normalize(stored) : stored
    if (loaded !== stored) saveJson(key, loaded)
    setValue(loaded)
    setReady(true)
  }, [key])

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (prev: T) => T)(prev) : next
        saveJson(key, resolved)
        return resolved
      })
    },
    [key],
  )

  return { value, setValue: update, ready }
}
