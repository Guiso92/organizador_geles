'use client'

import { useMemo, useState } from 'react'
import { FULL_LANES } from '@/lib/config/defaults'
import { glyph, patOf, patText } from '@/lib/config/helpers'
import { formatShort, todayStart } from '@/lib/samples/dates'
import { tubeKey } from '@/lib/samples/identifiers'
import { gridStyle, posOf } from '@/lib/samples/positions'
import type { AppConfig, LocationEntry, PackProgram, ParsedRow } from '@/lib/types'

type GelsViewProps = {
  cfg: AppConfig
  programs: PackProgram[]
  locations: LocationEntry[]
  excluded: LocationEntry[]
  filteredOut: ParsedRow[]
  gelCount: number
  emptyLanes: number
  bad: string[]
  dup: string[]
  scanned: string[]
  scanMessage: string
  locateMessage: React.ReactNode
  scanExtra: React.ReactNode
  printMessage: string
  onScan: (value: string) => void
  onLocate: (value: string) => void
  onResetRack: () => void
  onEdit: (index: number) => void
  onReleaseAsk: (gel: number) => void
  onReleaseConfirm: (gel: number) => void
  onReleaseCancel: () => void
  pendingRelease: number | null
  hitKey: string | null
  onPrintLoad: () => void
  onDownloadLoad: () => void
  onPrintVal: () => void
  onDownloadVal: () => void
}

export function GelsView({
  cfg,
  programs,
  locations,
  excluded,
  filteredOut,
  gelCount,
  emptyLanes,
  bad,
  dup,
  scanned,
  scanMessage,
  locateMessage,
  scanExtra,
  printMessage,
  onScan,
  onLocate,
  onResetRack,
  onEdit,
  onReleaseAsk,
  onReleaseConfirm,
  onReleaseCancel,
  pendingRelease,
  hitKey,
  onPrintLoad,
  onDownloadLoad,
  onPrintVal,
  onDownloadVal,
}: GelsViewProps) {
  const [scanValue, setScanValue] = useState('')
  const [locateValue, setLocateValue] = useState('')
  const [afQ, setAfQ] = useState('')
  const t0 = todayStart()

  const rack = useMemo(
    () =>
      locations
        .filter((e) => !e.excl && !e.r.disc)
        .sort(
          (a, b) =>
            (a.gel ?? 0) - (b.gel ?? 0) || (a.pos ?? 0) - (b.pos ?? 0) || (a.half || 0) - (b.half || 0),
        ),
    [locations],
  )

  const scannedCount = rack.filter((e) => scanned.includes(tubeKey(e.r.id, e.r.m))).length

  const afuera = [
    ...excluded.map((e) => ({ r: e.r, why: `Pendiente · ${e.prog} (no llena un gel)` })),
    ...filteredOut.map((r) => ({ r, why: 'Fuera del filtro' })),
  ]

  return (
    <div className="gels-layout">
      <section className="content-card">
        <h2>Escanear tubos</h2>
        <div className="scan-panel">
          <label className="intro" htmlFor="scn">
            Escaneá cada tubo
          </label>
          <input
            id="scn"
            value={scanValue}
            autoComplete="off"
            inputMode="numeric"
            placeholder="Número de ingreso"
            onChange={(event) => setScanValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              const v = scanValue.trim()
              setScanValue('')
              if (v) onScan(v)
            }}
          />
          {scanMessage && <p className="msg-line">{scanMessage}</p>}
          <div>{scanExtra}</div>
        </div>
        {rack.length > 0 && (
          <div className="rack-wrap">
            <h2>Gradilla de carga</h2>
            <p className="intro">
              Escaneados: {scannedCount} de {rack.length}.
            </p>
            <div className="rack">
              {(() => {
                let last: number | null = null
                const nodes: React.ReactNode[] = []
                for (const e of rack) {
                  if (e.gel !== last) {
                    last = e.gel
                    nodes.push(
                      <div className="rack-group" key={`g-${e.gel}`}>
                        <b>
                          Gel {e.gel} · {e.prog}
                        </b>
                      </div>,
                    )
                  }
                  const on = scanned.includes(tubeKey(e.r.id, e.r.m))
                  nodes.push(
                    <div className={on ? 'rack-cell on' : 'rack-cell'} key={`${e.rk}-${e.r.id}`}>
                      <span>{e.rk}</span>
                      <small>{String(e.r.id).slice(-4)}</small>
                      <i>
                        P{e.pos}
                        {e.half != null ? (e.half ? 'd' : 'i') : ''}
                      </i>
                    </div>,
                  )
                }
                return nodes
              })()}
            </div>
            <button className="secondary-button" type="button" onClick={onResetRack}>
              Empezar de nuevo la gradilla
            </button>
          </div>
        )}
      </section>

      <section className="content-card gels-main">
        <div className="scan-panel">
          <label htmlFor="ub">
            <b>Ubicar tubo</b>
          </label>
          <input
            id="ub"
            value={locateValue}
            autoComplete="off"
            inputMode="numeric"
            placeholder="Número de ingreso o código del tubo"
            onChange={(event) => setLocateValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              const v = locateValue.trim()
              setLocateValue('')
              if (v) onLocate(v)
            }}
          />
          <div>{locateMessage}</div>
        </div>

        <div className="tot-strip">
          <div>
            <b>{gelCount}</b>
            <span>geles</span>
          </div>
          {excluded.length > 0 && (
            <div className="bad">
              <b>{excluded.length}</b>
              <span>pendientes</span>
            </div>
          )}
          <div className={emptyLanes ? 'bad' : ''}>
            <b>{emptyLanes}</b>
            <span>calles vacías</span>
          </div>
        </div>

        {afuera.length > 0 && (
          <details className="afuera">
            <summary>
              <b>
                {afuera.length} muestra{afuera.length > 1 ? 's' : ''} quedaron afuera
              </b>
            </summary>
            <input
              type="search"
              placeholder="Buscar nº de ingreso, muestra o motivo"
              value={afQ}
              onChange={(event) => setAfQ(event.target.value)}
            />
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Ingreso</th>
                    <th>Muestra</th>
                    <th>Prácticas</th>
                    <th>Promesa</th>
                    <th>Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {afuera
                    .filter(({ r, why }) => {
                      const q = afQ.trim().toLowerCase()
                      if (!q) return true
                      return `${r.id} ${r.m} ${why} ${r.ps.map((p) => p.c).join(' ')}`
                        .toLowerCase()
                        .includes(q)
                    })
                    .map(({ r, why }, index) => (
                      <tr key={`${r.id}-${r.m}-${index}`}>
                        <td>
                          <b>{r.id}</b>
                        </td>
                        <td>{r.m}</td>
                        <td>{r.ps.map((p) => p.c).join('+')}</td>
                        <td>{r.fe ? formatShort(r.fe) : '—'}</td>
                        <td>{why}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </details>
        )}

        {bad.length > 0 && (
          <div className="warn-box">
            No se reconoció: {bad.join(', ')}. Revisá la tabla de códigos en Configuración.
          </div>
        )}
        {dup.length > 0 && (
          <div className="warn-box">
            Muestras repetidas: {[...new Set(dup)].join(', ')}. Si es una repetición, marcala como
            REPETICION.
          </div>
        )}

        <div className="row-actions">
          <button className="primary-button" type="button" onClick={onPrintLoad}>
            Imprimir hojas de carga
          </button>
          <button className="secondary-button" type="button" onClick={onDownloadLoad}>
            Descargar hojas de carga
          </button>
          <button className="primary-button" type="button" onClick={onPrintVal}>
            Imprimir hojas de validación
          </button>
          <button className="secondary-button" type="button" onClick={onDownloadVal}>
            Descargar hojas de validación
          </button>
          {printMessage && <span className="msg-line">{printMessage}</span>}
        </div>

        {!programs.length ? (
          <p className="table-empty">Todavía no hay muestras cargadas.</p>
        ) : (
          (() => {
            let gelCounter = 0
            return programs.map((P) => (
            <div className="program-block" key={P.prog}>
              <h3>{P.prog}</h3>
              <p className="intro">
                {P.n} muestra{P.n > 1 ? 's' : ''} →{' '}
                {P.gels.filter((g) => !(cfg.full !== false && !g.complete)).length} gel
                {P.gels.length !== 1 ? 'es' : ''}
                {P.pending.length ? ` · ${P.pending.length} pendiente${P.pending.length > 1 ? 's' : ''}` : ''}
              </p>
              <div className="gels-stack">
                {P.gels.map((g, gi) => {
                  const incomplete = cfg.full !== false && !g.complete
                  const gelLabel = incomplete ? null : ++gelCounter
                  const gid = incomplete
                    ? `x${gi}-${P.prog.replace(/\W/g, '').toLowerCase()}`
                    : String(gelLabel)

                  const cells: Record<
                    number,
                    { t: string | null; pat: string[]; half: boolean; s: ParsedRow[] }
                  > = {}
                  g.cols.forEach((c, ci) => {
                    c.s.forEach((r, si) => {
                      if (!r) return
                      const row = c.half ? Math.floor(si / 2) : si
                      const pos = posOf(ci, row)
                      ;(cells[pos] = cells[pos] || { t: c.t, pat: c.pat, half: c.half, s: [] }).s.push(r)
                    })
                  })

                  const vok = g.cols.every((c) => c.s.every((r) => !r || r.pk === c.t))

                  return (
                    <div className={incomplete ? 'gel-board inc' : 'gel-board'} key={`${P.prog}-${gi}`}>
                      <header>
                        <span>
                          {incomplete
                            ? `Gel incompleto · ${P.prog} · EXCLUIDO`
                            : `Gel ${gelLabel} · ${P.prog}`}
                        </span>
                        <span>{Object.keys(cells).length} de 9 posiciones</span>
                      </header>
                      {!incomplete && gelLabel != null && (
                        <div className="lib-wrap">
                          {pendingRelease === gelLabel ? (
                            <>
                              <b>¿El gel {gelLabel} se corrió de verdad?</b>
                              <button
                                className="primary-button"
                                type="button"
                                onClick={() => onReleaseConfirm(gelLabel)}
                              >
                                Sí, se corrió: liberar
                              </button>
                              <button className="secondary-button" type="button" onClick={onReleaseCancel}>
                                No
                              </button>
                            </>
                          ) : (
                            <button
                              className="secondary-button"
                              type="button"
                              onClick={() => onReleaseAsk(gelLabel)}
                            >
                              ✓ Marcar gel {gelLabel} como corrido
                            </button>
                          )}
                        </div>
                      )}
                      <div className="col-heads">
                        {g.cols.map((c, ci) => (
                          <span key={ci}>
                            Col. {ci + 1}:{' '}
                            {c.half
                              ? `${patText(c.pat)} · ${patText(c.pat)}`
                              : c.t === FULL_LANES.join(' ')
                                ? 'completa'
                                : patText(c.pat)}
                          </span>
                        ))}
                      </div>
                      {!incomplete && (
                        <p className={vok ? 'vchk' : 'vchk bad'}>
                          {vok
                            ? '✓ Antisueros verificados: cada columna lleva el mismo patrón de calles.'
                            : '⚠ Hay una columna con patrones de calles distintos: revisar.'}
                        </p>
                      )}
                      <div className="sqs">
                        {Array.from({ length: 9 }, (_, i) => {
                          const pos = i + 1
                          const q = cells[pos]
                          const style = gridStyle(pos)
                          const isHit = hitKey === `q-${gid}-${pos}`
                          return (
                            <div
                              className={isHit ? 'sq hit' : 'sq'}
                              id={`q-${gid}-${pos}`}
                              key={pos}
                              style={{ gridRow: style.gridRow, gridColumn: style.gridColumn }}
                            >
                              <div className="ls">
                                {!q
                                  ? Array.from({ length: 6 }, (_, lane) => (
                                      <div className="l e" key={lane} />
                                    ))
                                  : q.s.flatMap((r, j) =>
                                      q.pat.map((a) => (
                                        <div
                                          className={`l ${r.disc ? 'd' : r.rep ? 'rp' : `s${j % 2}`}`}
                                          key={`${r.id}-${a}-${j}`}
                                          title={`${r.id}: ${a}`}
                                        >
                                          {r.disc ? '' : glyph(a)}
                                        </div>
                                      )),
                                    )}
                              </div>
                              <div className="ids">
                                {q?.s.map((r, j) => (
                                  <button
                                    type="button"
                                    className={`k${j % 2}${r.disc ? ' dsc' : ''}`}
                                    key={`${r.id}-${j}`}
                                    onClick={() => onEdit(r.i)}
                                  >
                                    {r.id}
                                    {r.pri && <span className="pri">PRIORIDAD</span>}
                                    {r.rep && <span className="pri rpt">REPETICIÓN</span>}
                                  </button>
                                ))}
                              </div>
                              <small>
                                Posición {pos}
                                {!q ? ' · vacía' : ''}
                              </small>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}

                {P.pending.length > 0 && (
                  <div className="pend-box">
                    <header>
                      <b>
                        Pendientes · {P.prog} · {P.pending.length} muestra
                        {P.pending.length > 1 ? 's' : ''}
                      </b>
                      <span>No alcanzan para un gel lleno, quedan para la próxima corrida.</span>
                    </header>
                    <div className="pcs">
                      {P.pending.map((r) => (
                        <button
                          type="button"
                          className="pc"
                          key={`${r.id}-${r.m}-${r.i}`}
                          onClick={() => onEdit(r.i)}
                        >
                          <span>{r.id}</span>
                          <small>
                            {r.m} · {r.pk === FULL_LANES.join(' ') ? 'completa' : patText(r.pat)}
                            {r.rep ? ' · REPETICIÓN' : ''}
                            {r.fe ? ` · promesa ${formatShort(r.fe)}` : ''}
                          </small>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            ))
          })()
        )}
      </section>
      <div className="print-root" id="hojas" aria-hidden />
    </div>
  )
}
