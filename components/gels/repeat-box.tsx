import { glyph } from '@/lib/config/helpers'

export type RepeatDraft = {
  id: string
  m: string
  cs: string[]
  f: string
  base: string[]
  selected: string[]
}

type RepeatBoxProps = {
  draft: RepeatDraft
  antisera: string[]
  onChange: (selected: string[]) => void
  onConfirm: () => void
  onCancel: () => void
}

export function RepeatBox({ draft, antisera, onChange, onConfirm, onCancel }: RepeatBoxProps) {
  return (
    <div className="locate-box bad rep-box">
      <b>Ya se procesó</b>
      <span>
        {draft.id} · {draft.m}: corrida previamente. ¿Es una repetición?
      </span>
      <div className="rep-ants">
        Antisueros:{' '}
        {antisera.map((a) => (
          <label key={a}>
            <input
              type="checkbox"
              checked={draft.selected.includes(a)}
              onChange={(event) =>
                onChange(event.target.checked ? [...draft.selected, a] : draft.selected.filter((x) => x !== a))
              }
            />{' '}
            {glyph(a)}
          </label>
        ))}
      </div>
      <div className="row-actions">
        <button className="primary-button" type="button" onClick={onConfirm}>
          Agregar como repetición
        </button>
        <button className="secondary-button" type="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
