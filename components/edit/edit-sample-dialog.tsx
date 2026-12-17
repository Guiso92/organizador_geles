'use client'

import { useEffect, useState } from 'react'
import { norm } from '@/lib/config/helpers'
import { lineFor } from '@/lib/samples/serialize'
import type { WorkSample } from '@/lib/types'

type EditSampleDialogProps = {
  sample: WorkSample
  index: number
  onClose: () => void
  onSave: (index: number, sample: WorkSample | null) => void
}

function toggleFlag(sample: WorkSample, flag: 'priority' | 'discarded') {
  return { ...sample, [flag]: !sample[flag] }
}

export function EditSampleDialog({ sample, index, onClose, onSave }: EditSampleDialogProps) {
  const [line, setLine] = useState(lineFor(sample))

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="edit-dialog" role="dialog" aria-label="Editar muestra">
      <p>
        <b>
          Muestra {sample.id}
        </b>{' '}
        · {sample.sample}
      </p>
      <div className="row-actions">
        <input
          className="edit-line"
          value={line}
          aria-label="Línea de la muestra"
          onChange={(event) => setLine(event.target.value)}
        />
      </div>
      <div className="row-actions">
        <button
          className="primary-button"
          type="button"
          onClick={() => {
            const parts = line.replace(/ {2,}/g, '\t').split(/\t|;/).map((x) => x.trim()).filter(Boolean)
            const next = { ...sample }
            next.id = parts[0] || sample.id
            next.sample = parts[1] || sample.sample
            next.codes = String(parts.slice(2).filter((x) => !['PRIORIDAD', 'REPETICION', 'DESCARTADA'].includes(x.toUpperCase()) && !/^ANT=/i.test(x) && !/\d{4}/.test(x)).join('+'))
              .split(/[+\s,]+/)
              .filter(Boolean)
            next.priority = parts.some((x) => norm(x) === 'prioridad')
            next.repetition = parts.some((x) => norm(x) === 'repeticion')
            next.discarded = parts.some((x) => norm(x) === 'descartada')
            onSave(index, next)
          }}
        >
          Guardar cambios
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => onSave(index, toggleFlag(sample, 'priority'))}
        >
          {sample.priority ? 'Quitar prioridad' : 'Dar prioridad'}
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => onSave(index, toggleFlag(sample, 'discarded'))}
        >
          {sample.discarded ? 'Recuperar' : 'Descartar (deja el lugar vacío)'}
        </button>
        <button className="secondary-button" type="button" onClick={() => onSave(index, null)}>
          Eliminar y reorganizar
        </button>
        <button className="secondary-button" type="button" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
