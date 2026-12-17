'use client'

import { useCallback, useEffect, useState } from 'react'
import { loadJson, saveJson } from '@/lib/config/storage'

export function useLocalJson<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(fallback)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setValue(loadJson(key, fallback))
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
