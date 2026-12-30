import type { GelArmado } from '@/lib/acomodo-geles'
import { availableSamples, progOf } from '@/lib/config/helpers'
import { ingresoNumber, sampleKey } from '@/lib/samples/identifiers'
import type { AppConfig, PackColumn, ParsedRow, PdfCache } from '@/lib/types'

export type FilasPrograma = { prog: string; filas: ParsedRow[] }

type TypeBucket = { pk: string; pat: string[]; half: boolean; cap: number; s: ParsedRow[] }

export function ordenarFilas(cfg: AppConfig, rows: ParsedRow[], pdf: PdfCache | null = null): FilasPrograma[] {
  const byProg = new Map<string, ParsedRow[]>()
  for (const row of rows) {
    if (!byProg.has(row.prog)) byProg.set(row.prog, [])
    byProg.get(row.prog)!.push(row)
  }

  const listado = new Map((pdf?.rows ?? []).map((x, i) => [sampleKey(x.id), i]))
  const enListado = (r: ParsedRow) => listado.get(sampleKey(r.id)) ?? 1e9
  const ft = (r: ParsedRow) => (r.fe ? r.fe.getTime() : Number.MAX_SAFE_INTEGER)
  const cmp = {
    fecha: (a: ParsedRow, b: ParsedRow) => ft(a) - ft(b) || ingresoNumber(a.id) - ingresoNumber(b.id),
    ingreso: (a: ParsedRow, b: ParsedRow) => ingresoNumber(a.id) - ingresoNumber(b.id),
    listado: (a: ParsedRow, b: ParsedRow) => enListado(a) - enListado(b),
    escaneo: () => 0,
  }[cfg.order] || (() => 0)

  const progs = [...new Set(availableSamples(cfg).map((m) => progOf(cfg, m)))]
  return [...byProg]
    .sort((a, b) => progs.indexOf(a[0]) - progs.indexOf(b[0]))
    .map(([prog, list]) => ({
      prog,
      filas: [...list].sort((a, b) => Number(b.pri) - Number(a.pri) || cmp(a, b) || a.i - b.i),
    }))
}

export function armarAuto(items: ParsedRow[]): GelArmado<ParsedRow>[] {
  const types = new Map<string, TypeBucket>()
  for (const row of items) {
    if (!types.has(row.pk)) {
      types.set(row.pk, { pk: row.pk, pat: row.pat, half: row.half, cap: row.half ? 6 : 3, s: [] })
    }
    types.get(row.pk)!.s.push(row)
  }

  const ts = [...types.values()]
  let best = { c: ts.map(() => 0), n: 0 }
  const dfs = (i: number, c: number[], ncol: number, n: number) => {
    if (i === ts.length) {
      if (ncol % 3 === 0 && n > best.n) best = { c: [...c], n }
      return
    }
    for (let k = Math.floor(ts[i].s.length / ts[i].cap); k >= 0; k--) {
      c[i] = k
      dfs(i + 1, c, ncol + k, n + k * ts[i].cap)
    }
  }
  dfs(0, [], 0, 0)

  const ord = new Map(items.map((r, i) => [r, i]))
  const orden = (r: ParsedRow | null) => (r ? (ord.get(r) ?? 0) : 0)
  const cols: PackColumn[] = []
  ts.forEach((t, i) => {
    for (let k = 0; k < best.c[i]; k++) {
      cols.push({ t: t.pk, pat: t.pat, half: t.half, s: t.s.slice(k * t.cap, (k + 1) * t.cap) })
    }
  })
  cols.sort((x, y) => orden(x.s[0]) - orden(y.s[0]))

  const gels: GelArmado<ParsedRow>[] = []
  for (let i = 0; i < cols.length; i += 3) {
    const gelCols = cols.slice(i, i + 3)
    for (const pk of new Set(gelCols.map((c) => c.t))) {
      const same = gelCols.filter((c) => c.t === pk)
      const per = same[0].half ? 2 : 1
      const all = same.flatMap((c) => c.s).sort((x, y) => orden(x) - orden(y))
      for (let row = 0; row < 3; row++) {
        same.forEach((c, j) => {
          for (let h = 0; h < per; h++) {
            c.s[row * per + h] = all[(row * same.length + j) * per + h] ?? null
          }
        })
      }
    }
    gels.push({ cols: gelCols, complete: true })
  }
  return gels
}
