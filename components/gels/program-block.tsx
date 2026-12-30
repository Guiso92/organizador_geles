import { useState } from 'react'
import { GelBoard, sampleHandlers, type Manejo } from '@/components/gels/gel-board'
import { FULL_LANES } from '@/lib/config/defaults'
import { patText } from '@/lib/config/helpers'
import { formatShort } from '@/lib/samples/dates'
import type { PackProgram } from '@/lib/types'

type ProgramBlockProps = {
  program: PackProgram
  manejo: Manejo
  selectedHalf: boolean
  hitKey: string | null
  pendingRelease: string | null
  puedeDeshacer: boolean
  onReleaseAsk: (gid: string) => void
  onReleaseConfirm: (gid: string) => void
  onReleaseCancel: () => void
  onAceptar: (gid: string) => void
  onDeshacer: () => void
  onGelNuevo: () => void
  onCompletar: () => void
  onReacomodar: () => void
}

const plural = (n: number, singular: string, varios: string) => `${n} ${n === 1 ? singular : varios}`

export function ProgramBlock({
  program,
  manejo,
  selectedHalf,
  hitKey,
  pendingRelease,
  puedeDeshacer,
  onReleaseAsk,
  onReleaseConfirm,
  onReleaseCancel,
  onAceptar,
  onDeshacer,
  onGelNuevo,
  onCompletar,
  onReacomodar,
}: ProgramBlockProps) {
  const [confirmando, setConfirmando] = useState(false)
  const { prog, gels, pending } = program
  const armados = gels.filter((g) => !g.excl).length
  const enCurso = gels.find((g) => g.enCurso)
  const muestrasEnCurso = enCurso?.cols.reduce((n, c) => n + c.s.filter(Boolean).length, 0) ?? 0
  const hayHuecos = gels.some((g) => !g.enCurso && g.faltan.length)

  return (
    <div className="program-block" data-prog={prog}>
      <h3>{prog}</h3>
      <p className="intro">
        {plural(program.n, 'muestra', 'muestras')} → {plural(armados, 'gel', 'geles')}
        {muestrasEnCurso ? ` · ${muestrasEnCurso} en el gel en curso` : ''}
        {pending.length ? ` · ${plural(pending.length, 'pendiente', 'pendientes')}` : ''}
      </p>
      <div className="row-actions">
        {confirmando ? (
          <>
            <b>¿Reacomodar todo {prog}? Se arma de cero y las muestras pueden cambiar de lugar.</b>
            <button
              className="primary-button"
              type="button"
              onClick={() => {
                setConfirmando(false)
                onReacomodar()
              }}
            >
              Sí, reacomodar
            </button>
            <button className="secondary-button" type="button" onClick={() => setConfirmando(false)}>
              No
            </button>
          </>
        ) : (
          <>
            <button className="secondary-button" type="button" disabled={!puedeDeshacer} onClick={onDeshacer}>
              Deshacer
            </button>
            <button className="secondary-button" type="button" onClick={onGelNuevo}>
              Gel nuevo
            </button>
            <button className="secondary-button" type="button" disabled={!hayHuecos} onClick={onCompletar}>
              Completar huecos
            </button>
            <button className="secondary-button" type="button" onClick={() => setConfirmando(true)}>
              Reacomodar todo
            </button>
          </>
        )}
      </div>
      <div className="gels-stack">
        {gels.map((gel) => (
          <GelBoard
            key={gel.gid}
            prog={prog}
            gel={gel}
            manejo={manejo}
            selectedHalf={selectedHalf}
            hitKey={hitKey}
            releasing={pendingRelease === gel.gid}
            onReleaseAsk={() => onReleaseAsk(gel.gid)}
            onReleaseConfirm={() => onReleaseConfirm(gel.gid)}
            onReleaseCancel={onReleaseCancel}
            onAceptar={() => onAceptar(gel.gid)}
          />
        ))}
        {pending.length > 0 && (
          <div
            className="pend-box"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              manejo.onSoltar(null)
            }}
          >
            <header>
              <b>
                Pendientes · {prog} · {plural(pending.length, 'muestra', 'muestras')}
              </b>
              <span>Todavía no entran en el gel en curso.</span>
            </header>
            <div className="pcs">
              {pending.map((r) => (
                <button
                  type="button"
                  className={r.uid === manejo.uid ? 'pc sel' : 'pc'}
                  key={r.uid}
                  aria-pressed={r.uid === manejo.uid}
                  onClick={() => manejo.onTocar(r, null)}
                  {...sampleHandlers(r, manejo)}
                >
                  <span className={r.disc ? 'dsc' : undefined}>{r.id}</span>
                  <small>
                    {r.m} · {r.pk === FULL_LANES.join(' ') ? 'completa' : patText(r.pat)}
                    {r.pri ? ' · PRIORIDAD' : ''}
                    {r.rep ? ' · REPETICIÓN' : ''}
                    {r.disc ? ' · DESCARTADA' : ''}
                    {r.fe ? ` · promesa ${formatShort(r.fe)}` : ''}
                  </small>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
