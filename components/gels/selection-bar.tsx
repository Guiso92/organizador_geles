import type { ParsedRow } from '@/lib/types'

type SelectionBarProps = {
  row: ParsedRow | null
  error: string
  ubicada: boolean
  onPendientes: () => void
  onEditar: () => void
  onCancelar: () => void
}

export function SelectionBar({ row, error, ubicada, onPendientes, onEditar, onCancelar }: SelectionBarProps) {
  return (
    <div className="sel-bar" role="region" aria-label="Mover muestra">
      {row && (
        <span>
          <b>{row.id}</b> · {row.m}. Tocá el lugar de destino.
        </span>
      )}
      {error && (
        <p className="sel-error" role="alert">
          {error}
        </p>
      )}
      <div className="sel-actions">
        {row && ubicada && (
          <button className="secondary-button" type="button" onClick={onPendientes}>
            Pasar a pendientes
          </button>
        )}
        {row && (
          <button className="secondary-button" type="button" onClick={onEditar}>
            Editar
          </button>
        )}
        <button className="secondary-button" type="button" onClick={onCancelar}>
          {row ? 'Cancelar' : 'Cerrar'}
        </button>
      </div>
    </div>
  )
}
