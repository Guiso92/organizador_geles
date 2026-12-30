import { formatCell } from '@/lib/samples/positions'
import type { LocationEntry, PackGel, PackProgram } from '@/lib/types'

export type AvisoUbicacion = { uids: string[]; leido: boolean; cerrados: string[] }

type LocationBoxesProps = {
  aviso: AvisoUbicacion
  locations: LocationEntry[]
  programs: PackProgram[]
}

const textoFaltan = (gel: PackGel | undefined) =>
  gel?.faltan.length ? `Para cerrar este gel: ${gel.faltan.join(' · ')}` : ''

export function LocationBoxes({ aviso, locations, programs }: LocationBoxesProps) {
  const gels = programs.flatMap((p) => p.gels)
  const hits = aviso.uids.flatMap((uid) => locations.filter((l) => l.r.uid === uid))
  const fuera = aviso.uids.filter((uid) => !locations.some((l) => l.r.uid === uid))
  const otrosCerrados = gels.filter(
    (g) => aviso.cerrados.includes(g.gid) && g.complete && !hits.some((h) => h.gid === g.gid),
  )

  return (
    <>
      {otrosCerrados.map((g) => (
        <div className="locate-box" key={g.gid}>
          <b>Gel {g.numero} completo</b>
        </div>
      ))}
      {hits.map((h) => {
        const gel = gels.find((g) => g.gid === h.gid)
        const enCurso = programs.find((p) => p.prog === h.prog)?.gels.find((g) => g.enCurso)
        const sinLugarFijo = h.gel == null || (h.enCurso && (aviso.leido || h.excl))
        if (sinLugarFijo) {
          const donde = h.enCurso ? 'en el gel en curso' : 'en pendientes'
          return (
            <div className="locate-box espera" key={h.r.uid}>
              <b>{aviso.leido ? `Leído. Queda ${donde}` : h.enCurso ? 'Gel en curso' : 'Pendiente'}</b>
              <span>
                {h.r.id} · {h.r.m}
              </span>
              {enCurso && <span className="locate-cell">{textoFaltan(enCurso)}</span>}
            </div>
          )
        }
        const cerroGel = aviso.cerrados.includes(h.gid) && gel?.complete
        return (
          <div className="locate-box" key={h.r.uid}>
            {cerroGel && <b className="gel-cerrado">Gel {h.gel} completo</b>}
            {h.rk ? (
              <span className="rack-place">
                Gradilla · lugar <b>{h.rk}</b>
              </span>
            ) : null}
            <b>
              Gel {h.gel} · Posición {h.pos}
            </b>
            <span className="locate-cell">{formatCell(h.pos!)}</span>
            <span>
              {h.r.id} · {h.r.m} · calles {h.cl} ({h.ln.join(' ')})
              {h.half != null ? ` · mitad ${h.half ? 'derecha' : 'izquierda'}` : ''}
            </span>
            {h.incompleto && <span className="locate-cell">{textoFaltan(gel)}</span>}
          </div>
        )
      })}
      {fuera.length > 0 && aviso.leido && (
        <div className="locate-box bad">
          <b>Leído. Queda fuera del filtro</b>
        </div>
      )}
    </>
  )
}
