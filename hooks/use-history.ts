'use client'

import { useCallback } from 'react'
import { STORAGE_KEYS } from '@/lib/config/defaults'
import { formatShort, todayIso } from '@/lib/samples/dates'
import { historyKey, tubeKey } from '@/lib/samples/identifiers'
import { useLocalJson } from '@/hooks/use-local-json'
import type { HistEntry, LocationEntry, RunEntry } from '@/lib/types'

export function useHistory() {
  const { value: hist, setValue: setHist } = useLocalJson<Record<string, HistEntry[]>>(
    STORAGE_KEYS.hist,
    {},
  )
  const { value: runs, setValue: setRuns } = useLocalJson<RunEntry[]>(STORAGE_KEYS.runs, [])

  const releaseGel = useCallback(
    (gel: number, entries: LocationEntry[]) => {
      const es = entries.filter((e) => e.gel === gel && !e.excl && !e.r.disc)
      if (!es.length) return { removedIndexes: [] as number[], message: '' }

      const d = todayIso()
      const indexes = new Set(es.map((e) => e.r.i))
      setHist((prev) => {
        const next = { ...prev }
        for (const e of es) {
          const k = historyKey(e.r.id, e.r.m)
          next[k] = [...(next[k] || []), { d, gel, prog: e.prog, pat: e.r.pk, pos: e.pos ?? 0, rep: !!e.r.rep }]
        }
        return next
      })
      setRuns((prev) => [
        {
          d,
          t: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
          gel,
          prog: es[0].prog,
          n: es.length,
          ids: es.map((e) => e.r.id + (e.r.m !== es[0].prog ? ` (${e.r.m})` : '')),
        },
        ...prev,
      ])

      return {
        removedIndexes: [...indexes],
        message: `Gel ${gel} liberado: ${es.length} muestras guardadas en el historial (${formatShort(new Date())}). Los geles que quedan se renumeran.`,
        tubeKeys: es.map((e) => tubeKey(e.r.id, e.r.m)),
      }
    },
    [setHist, setRuns],
  )

  const clearHistory = useCallback(() => {
    setHist({})
    setRuns([])
  }, [setHist, setRuns])

  return { hist, runs, releaseGel, clearHistory }
}
