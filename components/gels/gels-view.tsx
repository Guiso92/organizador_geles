'use client'

import { useEffect, useMemo, useState } from 'react'
import type { Lugar, Manejo } from '@/components/gels/gel-board'
import { ProgramBlock } from '@/components/gels/program-block'
import { ScanInput } from '@/components/gels/scan-input'
import { SelectionBar } from '@/components/gels/selection-bar'
import type { Destino } from '@/lib/acomodo-geles'
import { formatShort } from '@/lib/samples/dates'
import { tubeKey } from '@/lib/samples/identifiers'
import type { LocationEntry, PackProgram, ParsedRow } from '@/lib/types'

type GelsViewProps = {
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
  onEdit: (uid: string) => void
  puedeDeshacer: (prog: string) => boolean
  destinosDe: (prog: string, uid: string) => Set<string>
  onMover: (prog: string, uid: string, destino: Destino | null) => string | undefined
  onDeshacer: (prog: string) => void
  onGelNuevo: (prog: string) => void
  onCompletar: (prog: string) => string | undefined
  onReacomodar: (prog: string) => void
  onAceptar: (prog: string, gid: string) => void
  onReleaseAsk: (gid: string) => void
  onReleaseConfirm: (prog: string, gid: string) => void
  onReleaseCancel: () => void
  pendingRelease: string | null
  hitKey: string | null
  onPrintLoad: () => void
  onDownloadLoad: () => void
  onPrintVal: () => void
  onDownloadVal: () => void
}

const SIN_DESTINOS = new Set<string>()

export function GelsView({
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
  puedeDeshacer,
  destinosDe,
  onMover,
  onDeshacer,
  onGelNuevo,
  onCompletar,
  onReacomodar,
  onAceptar,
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
  const [afQ, setAfQ] = useState('')
  const [marcada, setMarcada] = useState<{ prog: string; uid: string } | null>(null)
  const [error, setError] = useState('')

  const seleccion = useMemo(() => {
    if (!marcada) return null
    const entry = locations.find((e) => e.prog === marcada.prog && e.r.uid === marcada.uid)
    return entry ? { prog: marcada.prog, uid: marcada.uid, row: entry.r, ubicada: entry.pos != null } : null
  }, [marcada, locations])

  const activa = !!seleccion || !!error
  useEffect(() => {
    if (!activa) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setMarcada(null)
      setError('')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activa])

  const permitidos = seleccion ? destinosDe(seleccion.prog, seleccion.uid) : SIN_DESTINOS

  function limpiar() {
    setMarcada(null)
    setError('')
  }

  function moverSeleccion(prog: string, destino: Lugar | null) {
    if (!seleccion) return
    if (seleccion.prog !== prog) {
      setError(`${seleccion.prog} y ${prog} no se mezclan en un mismo gel.`)
      return
    }
    const problema = onMover(prog, seleccion.uid, destino)
    if (problema) setError(problema)
    else limpiar()
  }

  function manejoDe(prog: string): Manejo {
    const propia = seleccion?.prog === prog
    return {
      uid: propia ? seleccion.uid : null,
      permitidos: propia ? permitidos : SIN_DESTINOS,
      onTocar: (row, lugar) => {
        if (!seleccion || (!lugar && row && row.uid !== seleccion.uid)) {
          setError('')
          if (row) setMarcada({ prog, uid: row.uid })
          return
        }
        if (row?.uid === seleccion.uid) limpiar()
        else moverSeleccion(prog, lugar)
      },
      onArrastrar: (row) => {
        setError('')
        setMarcada({ prog, uid: row.uid })
      },
      onSoltar: (lugar) => moverSeleccion(prog, lugar),
      onFinArrastre: () => setMarcada(null),
    }
  }

  const rack = useMemo(
    () => locations.filter((e) => e.rk).sort((a, b) => a.rk! - b.rk!),
    [locations],
  )

  const scannedCount = rack.filter((e) => scanned.includes(tubeKey(e.r.id, e.r.m))).length

  const afuera = [
    ...excluded.map((e) => ({
      r: e.r,
      why: e.enCurso
        ? `En el gel en curso · ${e.prog}`
        : e.gel != null
          ? `En el gel ${e.gel}, incompleto · ${e.prog}`
          : `Pendiente · ${e.prog} (no llena un gel)`,
    })),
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
          <ScanInput id="scn" placeholder="Número de ingreso" onSubmit={onScan} />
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
                let last: string | null = null
                const nodes: React.ReactNode[] = []
                for (const e of rack) {
                  if (e.gid !== last) {
                    last = e.gid
                    nodes.push(
                      <div className="rack-group" key={`g-${e.gid}`}>
                        <b>
                          Gel {e.gel} · {e.prog}
                        </b>
                      </div>,
                    )
                  }
                  const on = scanned.includes(tubeKey(e.r.id, e.r.m))
                  nodes.push(
                    <div className={on ? 'rack-cell on' : 'rack-cell'} key={e.r.uid}>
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
          <ScanInput id="ub" placeholder="Número de ingreso o código del tubo" onSubmit={onLocate} />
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
                    .map(({ r, why }) => (
                      <tr key={r.uid}>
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
          programs.map((program) => (
            <ProgramBlock
              key={program.prog}
              program={program}
              manejo={manejoDe(program.prog)}
              selectedHalf={!!seleccion?.row.half}
              hitKey={hitKey}
              pendingRelease={pendingRelease}
              puedeDeshacer={puedeDeshacer(program.prog)}
              onReleaseAsk={onReleaseAsk}
              onReleaseConfirm={(gid) => {
                limpiar()
                onReleaseConfirm(program.prog, gid)
              }}
              onReleaseCancel={onReleaseCancel}
              onAceptar={(gid) => {
                limpiar()
                onAceptar(program.prog, gid)
              }}
              onDeshacer={() => {
                limpiar()
                onDeshacer(program.prog)
              }}
              onGelNuevo={() => {
                setError('')
                onGelNuevo(program.prog)
              }}
              onCompletar={() => {
                setMarcada(null)
                setError(onCompletar(program.prog) ?? '')
              }}
              onReacomodar={() => {
                limpiar()
                onReacomodar(program.prog)
              }}
            />
          ))
        )}
      </section>
      {activa && (
        <SelectionBar
          row={seleccion?.row ?? null}
          error={error}
          ubicada={!!seleccion?.ubicada}
          onPendientes={() => seleccion && moverSeleccion(seleccion.prog, null)}
          onEditar={() => {
            if (seleccion) onEdit(seleccion.uid)
            limpiar()
          }}
          onCancelar={limpiar}
        />
      )}
      <div className="print-root" id="hojas" aria-hidden />
    </div>
  )
}
