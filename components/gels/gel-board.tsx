import { useState } from 'react'
import { FULL_LANES } from '@/lib/config/defaults'
import { glyph, patText } from '@/lib/config/helpers'
import { claveLugar } from '@/lib/samples/acomodo-programas'
import { gridStyle, posOf } from '@/lib/samples/positions'
import type { PackColumn, PackGel, ParsedRow } from '@/lib/types'

export type Lugar = { gelId: string; pos: number; lado: 0 | 1 }

export type Manejo = {
  uid: string | null
  permitidos: Set<string>
  onTocar: (row: ParsedRow | null, lugar: Lugar | null) => void
  onArrastrar: (row: ParsedRow) => void
  onSoltar: (lugar: Lugar | null) => void
  onFinArrastre: () => void
}

type GelBoardProps = {
  prog: string
  gel: PackGel
  manejo: Manejo
  selectedHalf: boolean
  hitKey: string | null
  releasing: boolean
  onReleaseAsk: () => void
  onReleaseConfirm: () => void
  onReleaseCancel: () => void
  onAceptar: () => void
}

function columnTitle(col: PackColumn) {
  if (!col.t) return 'vacía'
  if (col.half) return `${patText(col.pat)} · ${patText(col.pat)}`
  return col.t === FULL_LANES.join(' ') ? 'completa' : patText(col.pat)
}

export function sampleHandlers(row: ParsedRow, manejo: Manejo) {
  return {
    draggable: true,
    onDragStart: (event: React.DragEvent) => {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', row.id)
      window.setTimeout(() => manejo.onArrastrar(row), 0)
    },
    onDragEnd: manejo.onFinArrastre,
  }
}

function dropHandlers(lugar: Lugar, manejo: Manejo) {
  return {
    onDragOver: (event: React.DragEvent) => event.preventDefault(),
    onDrop: (event: React.DragEvent) => {
      event.preventDefault()
      manejo.onSoltar(lugar)
    },
  }
}

export function GelBoard({
  prog,
  gel,
  manejo,
  selectedHalf,
  hitKey,
  releasing,
  onReleaseAsk,
  onReleaseConfirm,
  onReleaseCancel,
  onAceptar,
}: GelBoardProps) {
  const [confirmando, setConfirmando] = useState(false)
  const incompleto = gel.faltan.length > 0
  const muestras = gel.cols.reduce((n, c) => n + c.s.filter(Boolean).length, 0)
  const vacio = muestras === 0
  const verificado = gel.cols.every((c) => c.s.every((r) => !r || r.pk === c.t))
  const nombre = gel.numero == null ? 'Gel en curso' : `Gel ${gel.numero}`
  const clase = ['gel-board', incompleto ? 'inc' : '', gel.enCurso ? 'curso' : ''].filter(Boolean).join(' ')

  const ocupadas = new Set(
    gel.cols.flatMap((c, ci) =>
      c.s.flatMap((r, si) => (r ? [posOf(ci, c.half ? Math.floor(si / 2) : si)] : [])),
    ),
  )

  function renderPosition(pos: number) {
    const ci = (pos - 1) % 3
    const row = Math.floor((pos - 1) / 3)
    const col = gel.cols[ci]
    const partida = col.t ? col.half : !!manejo.uid && selectedHalf
    const lugares = (partida ? [0, 1] : [0]).map((lado) => ({
      lado: lado as 0 | 1,
      row: (col.half ? col.s[row * 2 + lado] : lado === 0 ? col.s[row] : null) ?? null,
    }))
    const style = gridStyle(pos)
    const key = `q-${gel.gid}-${pos}`
    const libre = lugares.every((l) => !l.row)

    return (
      <div
        className={hitKey === key ? 'sq hit' : 'sq'}
        id={key}
        key={pos}
        style={{ gridRow: style.gridRow, gridColumn: style.gridColumn }}
      >
        <div className="ls">
          {lugares.map(({ lado, row: r }) => {
            const lugar: Lugar = { gelId: gel.gid, pos, lado }
            const permitido = manejo.permitidos.has(claveLugar(gel.gid, pos, lado))
            const marcada = !!r && r.uid === manejo.uid
            const ladoTexto = partida ? (lado ? ', derecha' : ', izquierda') : ''
            return (
              <div
                key={lado}
                className={['lugar', permitido ? 'ok' : '', marcada ? 'sel' : ''].filter(Boolean).join(' ')}
                data-lugar={`${pos}-${lado}`}
                role={permitido ? 'button' : undefined}
                tabIndex={permitido ? 0 : undefined}
                aria-label={permitido ? `Mover a posición ${pos}${ladoTexto}` : undefined}
                onClick={() => manejo.onTocar(r, lugar)}
                onKeyDown={(event) => {
                  if (!permitido || (event.key !== 'Enter' && event.key !== ' ')) return
                  event.preventDefault()
                  manejo.onTocar(r, lugar)
                }}
                {...dropHandlers(lugar, manejo)}
                {...(r ? sampleHandlers(r, manejo) : {})}
              >
                {r
                  ? col.pat.map((a) => (
                      <div
                        className={`l ${r.disc ? 'd' : r.rep ? 'rp' : `s${lado}`}`}
                        key={a}
                        title={`${r.id}: ${a}`}
                      >
                        {r.disc ? '' : glyph(a)}
                      </div>
                    ))
                  : Array.from({ length: partida ? 3 : 6 }, (_, lane) => <div className="l e" key={lane} />)}
              </div>
            )
          })}
        </div>
        <div className="ids">
          {!libre &&
            lugares.map(({ lado, row: r }) => {
              const lugar: Lugar = { gelId: gel.gid, pos, lado }
              return r ? (
                <button
                  type="button"
                  className={`k${lado}${r.disc ? ' dsc' : ''}${r.uid === manejo.uid ? ' sel' : ''}`}
                  key={r.uid}
                  aria-pressed={r.uid === manejo.uid}
                  onClick={() => manejo.onTocar(r, lugar)}
                  {...dropHandlers(lugar, manejo)}
                  {...sampleHandlers(r, manejo)}
                >
                  {r.id}
                  {r.pri && <span className="pri">PRIORIDAD</span>}
                  {r.rep && <span className="pri rpt">REPETICIÓN</span>}
                </button>
              ) : (
                <span
                  className="hueco"
                  key={lado}
                  onClick={() => manejo.onTocar(null, lugar)}
                  {...dropHandlers(lugar, manejo)}
                >
                  {lado ? 'derecha libre' : 'izquierda libre'}
                </span>
              )
            })}
        </div>
        <small>
          Posición {pos}
          {libre ? ' · vacía' : ''}
        </small>
      </div>
    )
  }

  return (
    <div className={clase} data-gel={gel.gid}>
      {incompleto && !vacio && (
        <p className={gel.enCurso ? 'faltan grande' : 'faltan'}>
          Para cerrar este gel: {gel.faltan.join(' · ')}
        </p>
      )}
      <header>
        <span>
          {nombre} · {prog}
          {gel.enCurso && gel.numero != null ? ' · en curso' : ''}
          {incompleto && (!gel.enCurso || !gel.excl) && !vacio ? ' · INCOMPLETO' : ''}
          {vacio ? ' · vacío' : ''}
        </span>
        <span>{ocupadas.size} de 9 posiciones</span>
      </header>
      {!gel.excl && (
        <div className="lib-wrap">
          {releasing ? (
            <>
              <b>¿El gel {gel.numero} se corrió de verdad?</b>
              <button className="primary-button" type="button" onClick={onReleaseConfirm}>
                Sí, se corrió: liberar
              </button>
              <button className="secondary-button" type="button" onClick={onReleaseCancel}>
                No
              </button>
            </>
          ) : (
            <button className="secondary-button" type="button" onClick={onReleaseAsk}>
              ✓ Marcar gel {gel.numero} como corrido
            </button>
          )}
        </div>
      )}
      {gel.excl && !vacio && (
        <div className="lib-wrap">
          {confirmando ? (
            <>
              <b>
                {gel.faltan.join(' · ')}. Quedan {gel.callesVacias} calles vacías. ¿Correrlo igual?
              </b>
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  setConfirmando(false)
                  onAceptar()
                }}
              >
                Sí, correr incompleto
              </button>
              <button className="secondary-button" type="button" onClick={() => setConfirmando(false)}>
                No
              </button>
            </>
          ) : (
            <button className="secondary-button" type="button" onClick={() => setConfirmando(true)}>
              Correr igual incompleto
            </button>
          )}
        </div>
      )}
      <div className="col-heads">
        {gel.cols.map((c, ci) => (
          <span key={ci}>
            Col. {ci + 1}: {columnTitle(c)}
          </span>
        ))}
      </div>
      {!gel.excl && (
        <p className={verificado ? 'vchk' : 'vchk bad'}>
          {verificado
            ? '✓ Antisueros verificados: cada columna lleva el mismo patrón de calles.'
            : '⚠ Hay una columna con patrones de calles distintos: revisar.'}
        </p>
      )}
      <div className="sqs">{Array.from({ length: 9 }, (_, i) => renderPosition(i + 1))}</div>
    </div>
  )
}
