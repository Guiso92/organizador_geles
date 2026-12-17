'use client'

import { availableSamples } from '@/lib/config/helpers'
import { formatShort } from '@/lib/samples/dates'
import { formatCell } from '@/lib/samples/positions'
import { ingresoNumber, sampleKey } from '@/lib/samples/identifiers'
import type { AppConfig, LocationEntry, PdfCache } from '@/lib/types'

type PatientListViewProps = {
  cfg: AppConfig
  locations: LocationEntry[]
  pdf: PdfCache | null
  gelTsv: string
  onCopy: (text: string, label: string) => void
  copyMessage: string
}

export function PatientListView({
  cfg,
  locations,
  pdf,
  gelTsv,
  onCopy,
  copyMessage,
}: PatientListViewProps) {
  const progs = availableSamples(cfg)
  const ko =
    cfg.order === 'listado' && pdf
      ? (r: LocationEntry) => {
          const i = pdf.rows.findIndex((x) => sampleKey(x.id) === sampleKey(r.r.id))
          return i < 0 ? 1e9 : i
        }
      : (r: LocationEntry) => ingresoNumber(r.r.id)

  const sorted = [...locations].sort(
    (a, b) =>
      ko(a) - ko(b) ||
      ingresoNumber(a.r.id) - ingresoNumber(b.r.id) ||
      progs.indexOf(a.r.m) - progs.indexOf(b.r.m),
  )

  let patientTsv =
    'Ingreso\tMuestra\tPráctica solicitada\tGel\tPosición\tCalles\tFecha de promesa\tEstado\n'
  let prev: string | null = null
  const rows = sorted.map((x) => {
    const first = prev !== sampleKey(x.r.id)
    prev = sampleKey(x.r.id)
    const st = x.r.disc
      ? 'descartada'
      : x.out
        ? 'FUERA DEL FILTRO · queda para otra corrida'
        : x.excl
          ? 'PENDIENTE · no alcanza para un gel lleno'
          : `Gel ${x.gel} · Posición ${x.pos} (${formatCell(x.pos!)}) · calles ${x.cl}`
    const practices = x.r.ps.map((p) => `${p.c} ${p.n}`)
    for (const p of practices) {
      patientTsv += `${x.r.id}\t${x.r.m}\t${p}\t${x.r.disc || x.excl ? '' : x.gel}\t${
        x.r.disc || x.excl ? '' : x.pos
      }\t${x.r.disc || x.excl ? '' : x.cl}\t${x.r.fe ? x.r.fe.toLocaleString('es-AR') : ''}\t${
        x.r.disc ? 'DESCARTADA' : x.excl ? 'EXCLUIDA' : ''
      }\n`
    }
    return { x, first, st, practices }
  })

  return (
    <section className="content-card">
      {sorted.length ? (
        <>
          <h2>Listado de pacientes</h2>
          <p className="intro">
            {cfg.order === 'listado' && pdf
              ? 'En el orden del listado (PDF)'
              : 'Ordenado por número de ingreso'}
            , después por muestra y práctica solicitada.
          </p>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Ingreso</th>
                  <th>Muestra</th>
                  <th>Práctica solicitada</th>
                  <th>Ubicación</th>
                  <th>Promesa</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ x, first, st, practices }, index) => (
                  <tr key={`${x.r.id}-${x.r.m}-${index}`} className={first ? 'new-patient' : ''}>
                    <td>{first ? <b>{x.r.id}</b> : ''}</td>
                    <td>
                      {x.r.m}
                      {x.r.rep ? ' (repetición)' : ''}
                    </td>
                    <td>
                      {practices.map((p) => (
                        <div key={p}>{p}</div>
                      ))}
                    </td>
                    <td className={x.r.disc || x.excl ? 'late' : ''}>{st}</td>
                    <td>{x.r.fe ? formatShort(x.r.fe) : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="table-empty">Todavía no hay muestras cargadas.</p>
      )}
      <div className="row-actions">
        <button className="primary-button" type="button" onClick={() => onCopy(patientTsv, 'listado')}>
          Copiar listado por paciente
        </button>
        <button className="secondary-button" type="button" onClick={() => onCopy(gelTsv, 'gel')}>
          Copiar distribución por gel
        </button>
        {copyMessage && <span className="msg-line">{copyMessage}</span>}
      </div>
    </section>
  )
}
