'use client'

import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_CONFIG, LEGACY_KEYS, STORAGE_KEYS } from '@/lib/config/defaults'
import { clone, mergeConfig } from '@/lib/config/helpers'
import { loadJson, loadString, removeKeys, saveJson, saveString } from '@/lib/config/storage'
import type { AppConfig, GelOrder } from '@/lib/types'

export function useConfig() {
  const [cfg, setCfg] = useState<AppConfig>(DEFAULT_CONFIG)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    removeKeys(LEGACY_KEYS)
    const stored = loadJson<Partial<AppConfig>>(STORAGE_KEYS.cfg, {})
    const merged = mergeConfig(stored)
    const ord = loadString(STORAGE_KEYS.ord)
    if (ord && ['listado', 'escaneo', 'ingreso', 'fecha'].includes(ord) && merged.v === 8) {
      merged.order = ord as GelOrder
    }
    setCfg(merged)
    saveJson(STORAGE_KEYS.cfg, merged)
    setReady(true)
  }, [])

  const save = useCallback((next: AppConfig | ((prev: AppConfig) => AppConfig)) => {
    setCfg((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next
      saveJson(STORAGE_KEYS.cfg, resolved)
      saveString(STORAGE_KEYS.ord, resolved.order)
      return resolved
    })
  }, [])

  const setOrder = useCallback(
    (order: GelOrder) => {
      save((prev) => ({ ...prev, order }))
    },
    [save],
  )

  const restoreDefaults = useCallback(() => {
    save((prev) => {
      const next = clone(DEFAULT_CONFIG)
      next.order = prev.order
      next.full = prev.full
      return next
    })
  }, [save])

  return { cfg, ready, save, setOrder, restoreDefaults }
}
