'use client'

import { useCallback, useState } from 'react'
import { useLocalJson } from '@/hooks/use-local-json'
import type { Acomodo } from '@/lib/acomodo-geles'
import { STORAGE_KEYS } from '@/lib/config/defaults'
import { acomodoDe, type AcomodoProgramas, type Firma } from '@/lib/samples/acomodo-programas'

const MAX_DESHACER = 20

export function useAcomodo() {
  const { value: acomodos, setValue: setAcomodos, ready } = useLocalJson<AcomodoProgramas>(STORAGE_KEYS.acomodo, {})
  const { value: firma, setValue: setFirma } = useLocalJson<Firma>(STORAGE_KEYS.acomodoFirma, {})
  const [historial, setHistorial] = useState<Record<string, Acomodo[]>>({})

  const guardar = useCallback(
    (next: AcomodoProgramas, nextFirma: Firma) => {
      setAcomodos(next)
      setFirma(nextFirma)
      setHistorial({})
    },
    [setAcomodos, setFirma],
  )

  const cambiarAMano = useCallback(
    (prog: string, next: Acomodo) => {
      const previo = acomodoDe(acomodos, prog)
      setHistorial((prev) => ({ ...prev, [prog]: [...(prev[prog] ?? []), previo].slice(-MAX_DESHACER) }))
      setAcomodos((prev) => ({ ...prev, [prog]: next }))
    },
    [acomodos, setAcomodos],
  )

  const deshacer = useCallback(
    (prog: string) => {
      const pila = historial[prog] ?? []
      if (!pila.length) return
      setHistorial((prev) => ({ ...prev, [prog]: pila.slice(0, -1) }))
      setAcomodos((prev) => ({ ...prev, [prog]: pila[pila.length - 1] }))
    },
    [historial, setAcomodos],
  )

  const puedeDeshacer = useCallback((prog: string) => !!historial[prog]?.length, [historial])

  return { acomodos, firma, ready, guardar, cambiarAMano, deshacer, puedeDeshacer }
}
