import { availableSamples, progOf } from '@/lib/config/helpers'
import { ingresoNumber, sampleKey } from '@/lib/samples/identifiers'
import type { AppConfig, PackColumn, PackGel, PackProgram, ParsedRow, PdfCache } from '@/lib/types'

function pdfIndex(pdf: PdfCache | null, row: ParsedRow) {
  if (!pdf) return 0
  const map = new Map(pdf.rows.map((x, i) => [sampleKey(x.id), i]))
  const i = map.get(sampleKey(row.id))
  return i === undefined ? 1e9 : i
}

export function packRows(cfg: AppConfig, rows: ParsedRow[], pdf: PdfCache | null = null): PackProgram[] {
  const byProg = new Map<string, ParsedRow[]>()
  for (const row of rows) {
    if (!byProg.has(row.prog)) byProg.set(row.prog, [])
    byProg.get(row.prog)!.push(row)
  }

  const ft = (r: ParsedRow) => (r.fe ? r.fe.getTime() : Infinity)
  const cmp = {
    fecha: (a: ParsedRow, b: ParsedRow) => ft(a) - ft(b) || ingresoNumber(a.id) - ingresoNumber(b.id),
    ingreso: (a: ParsedRow, b: ParsedRow) => ingresoNumber(a.id) - ingresoNumber(b.id),
    listado: (a: ParsedRow, b: ParsedRow) => pdfIndex(pdf, a) - pdfIndex(pdf, b),
    escaneo: () => 0,
  }[cfg.order] || (() => 0)

  const out: PackProgram[] = []
  const progs = [...new Set(availableSamples(cfg).map((m) => progOf(cfg, m)))]

  for (const [prog, list] of [...byProg].sort(
    (a, b) => progs.indexOf(a[0]) - progs.indexOf(b[0]),
  )) {
    const items = [...list].sort((a, b) => Number(b.pri) - Number(a.pri) || cmp(a, b) || a.i - b.i)
    const gels: PackGel[] = []

    type TypeBucket = { pk: string; pat: string[]; half: boolean; cap: number; s: ParsedRow[] }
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
    const cols: PackColumn[] = []
    ts.forEach((t, i) => {
      for (let k = 0; k < best.c[i]; k++) {
        cols.push({
          t: t.pk,
          pat: t.pat,
          half: t.half,
          s: t.s.slice(k * t.cap, (k + 1) * t.cap),
        })
      }
    })
    cols.sort((x, y) => (ord.get(x.s[0] as ParsedRow) ?? 0) - (ord.get(y.s[0] as ParsedRow) ?? 0))

    for (let i = 0; i < cols.length; i += 3) {
      const g: PackGel = { cols: cols.slice(i, i + 3), complete: true }
      for (const pk of new Set(g.cols.map((c) => c.t))) {
        const C = g.cols.filter((c) => c.t === pk)
        const per = C[0].half ? 2 : 1
        const all = C.flatMap((c) => c.s as ParsedRow[]).sort(
          (x, y) => (ord.get(x) ?? 0) - (ord.get(y) ?? 0),
        )
        for (let row = 0; row < 3; row++) {
          C.forEach((c, j) => {
            for (let h = 0; h < per; h++) {
              c.s[row * per + h] = all[(row * C.length + j) * per + h] ?? null
            }
          })
        }
      }
      gels.push(g)
    }

    const used = new Set(cols.flatMap((c) => c.s.filter(Boolean) as ParsedRow[]))
    const rest = items.filter((r) => !used.has(r))

    if (cfg.full !== false) {
      out.push({ prog, n: list.length, gels, pending: rest })
      continue
    }

    const incomplete: PackGel[] = []
    for (const r of rest) {
      const t = r.pk
      const per = r.half ? 2 : 1
      let put = false
      for (const g of incomplete) {
        for (let p = 0; p < 9 && !put; p++) {
          const c = g.cols[p % 3]
          const row = Math.floor(p / 3)
          if (c.t && c.t !== t) continue
          if (c.s.length < row * per || c.s.length >= (row + 1) * per) continue
          c.t = t
          c.pat = r.pat
          c.half = r.half
          c.s.push(r)
          put = true
        }
        if (put) break
      }
      if (!put) {
        incomplete.push({
          cols: [
            { t, pat: r.pat, half: r.half, s: [r] },
            { t: null, pat: [], half: false, s: [] },
            { t: null, pat: [], half: false, s: [] },
          ],
          complete: false,
        })
      }
    }
    for (const g of incomplete) {
      g.cols = g.cols.filter((c) => c.s.length)
      g.complete = false
      gels.push(g)
    }
    out.push({ prog, n: list.length, gels, pending: [] })
  }

  return out
}
