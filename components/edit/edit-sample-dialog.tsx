'use client'

import { useEffect, useState } from 'react'
import { lineFor, parseWorkline } from '@/lib/samples/serialize'
import type { WorkSample } from '@/lib/types'

type EditSampleDialogProps = {
  sample: WorkSample
  onClose: () => void
  onSave: (sample: WorkSample | null) => void
}

function toggleFlag(sample: WorkSample, flag: 'priority' | 'discarded') {
  return { ...sample, [flag]: !sample[flag] }
}

export function EditSampleDialog({ sample, onClose, onSave }: EditSampleDialogProps) {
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
            const parsed = parseWorkline(line.replace(/ {2,}/g, '\t'))
            onSave(parsed ? { ...parsed, uid: sample.uid, scanIndex: sample.scanIndex } : sample)
          }}
        >
          Guardar cambios
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => onSave(toggleFlag(sample, 'priority'))}
        >
          {sample.priority ? 'Quitar prioridad' : 'Dar prioridad'}
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => onSave(toggleFlag(sample, 'discarded'))}
        >
          {sample.discarded ? 'Recuperar' : 'Descartar (deja el lugar vacío)'}
        </button>
        <button className="secondary-button" type="button" onClick={() => onSave(null)}>
          Eliminar
        </button>
        <button className="secondary-button" type="button" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
