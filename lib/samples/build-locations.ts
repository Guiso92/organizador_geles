import { FULL_LANES } from '@/lib/config/defaults'
import { formatShort } from '@/lib/samples/dates'
import { posOf } from '@/lib/samples/positions'
import type { AppConfig, LocationEntry, PackProgram, ParsedRow } from '@/lib/types'

export type BuildResult = {
  locations: LocationEntry[]
  excluded: LocationEntry[]
  gelCount: number
  emptyLanes: number
  gelTsv: string
  programsHtmlMeta: PackProgram[]
}

export function buildLocations(cfg: AppConfig, programs: PackProgram[]): BuildResult {
  const locations: LocationEntry[] = []
  const excluded: LocationEntry[] = []
  let gelCount = 0
  let emptyLanes = 0
  let gelTsv =
    'Gel\tPrograma\tPosición\tFila/columna\tCalles\tIngreso\tMuestra\tCódigos\tAntisueros\tFecha de promesa\n'

  for (const P of programs) {
    for (const [gi, g] of P.gels.entries()) {
      const incomplete = cfg.full !== false && !g.complete
      const lab = incomplete ? null : ++gelCount
      const gid = incomplete ? `x${gi}-${P.prog.replace(/\W/g, '').toLowerCase()}` : String(lab)

      g.cols.forEach((c, ci) => {
        c.s.forEach((r, si) => {
          if (!r) return
          const row = c.half ? Math.floor(si / 2) : si
          const half = c.half ? si % 2 : null
          const pos = posOf(ci, row)
          const ln = c.pat
          const c1 = half === 1 ? ln.length + 1 : 1
          const cl = `${c1}–${c1 + ln.length - 1}`
          const entry: LocationEntry = {
            r,
            prog: P.prog,
            gel: lab,
            gid,
            pos,
            c1,
            c2: c1 + ln.length - 1,
            cl,
            ln,
            half,
            excl: incomplete,
          }
          locations.push(entry)
          if (incomplete && !r.disc) excluded.push(entry)
          gelTsv += `${incomplete ? 'EXCLUIDA (gel incompleto)' : lab}\t${P.prog}\t${pos}\tfila\t${cl}\t${r.id}${r.disc ? ' (DESCARTADA)' : ''}\t${r.m}\t${r.cs.join('+')}\t${ln.join(' ')}\t${r.fe ? r.fe.toLocaleString('es-AR') : ''}\n`
        })
      })

      if (!incomplete) {
        for (let pos = 1; pos <= 9; pos++) {
          const used = g.cols.some((c, ci) =>
            c.s.some((r, si) => {
              if (!r) return false
              const row = c.half ? Math.floor(si / 2) : si
              return posOf(ci, row) === pos
            }),
          )
          if (!used) emptyLanes += 6
        }
      }
    }

    for (const r of P.pending) {
      const entry: LocationEntry = {
        r,
        prog: P.prog,
        gel: null,
        gid: 'p',
        pos: null,
        c1: 1,
        c2: r.pat.length,
        cl: '1–' + r.pat.length,
        ln: r.pat,
        half: null,
        excl: true,
      }
      locations.push(entry)
      if (!r.disc) excluded.push(entry)
    }
  }

  const rack = locations
    .filter((e) => !e.excl && !e.r.disc)
    .sort((a, b) => (a.gel ?? 0) - (b.gel ?? 0) || (a.pos ?? 0) - (b.pos ?? 0) || (a.half || 0) - (b.half || 0))
  rack.forEach((e, i) => {
    e.rk = i + 1
  })

  return { locations, excluded, gelCount, emptyLanes, gelTsv, programsHtmlMeta: programs }
}

export function isFullPattern(pk: string) {
  return pk === FULL_LANES.join(' ')
}

export function formatPromise(row: ParsedRow) {
  return row.fe ? formatShort(row.fe) : ''
}
