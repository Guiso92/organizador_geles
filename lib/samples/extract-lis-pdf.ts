import { findPractice, sampleTypesOf } from '@/lib/config/helpers'
import { dateIn, formatLong, formatShort, parseDate } from '@/lib/samples/dates'
import { PREFIJO_INGRESO } from '@/lib/samples/identifiers'
import type { AppConfig, PdfCache, PdfPatient } from '@/lib/types'

async function pdfLines(file: File, onProgress?: (msg: string) => void) {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString()
  const document = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  const lines: string[] = []

  for (let pageNo = 1; pageNo <= document.numPages; pageNo++) {
    onProgress?.(`Leyendo página ${pageNo} de ${document.numPages}…`)
    const content = await (await document.getPage(pageNo)).getTextContent()
    const rows: { y: number; items: { x: number; width: number; text: string }[] }[] = []
    for (const entry of content.items) {
      if (!('str' in entry) || !entry.str.trim()) continue
      const item = entry as { str: string; transform: number[]; width?: number }
      const y = item.transform[5]
      const tol = Math.max(3, Math.abs(item.transform[3] || 0) * 0.5)
      let row = rows.find((candidate) => Math.abs(candidate.y - y) < tol)
      if (!row) {
        row = { y, items: [] }
        rows.push(row)
      }
      row.items.push({ x: item.transform[4], width: item.width ?? 0, text: item.str })
    }
    rows
      .sort((a, b) => b.y - a.y)
      .forEach((row) => {
        let line = ''
        let end = -Infinity
        row.items
          .sort((a, b) => a.x - b.x)
          .forEach((item) => {
            line += (end !== -Infinity && item.x - end > 1.5 ? ' ' : '') + item.text
            end = item.x + item.width
          })
        lines.push(line.replace(/\s+/g, ' ').trim())
      })
  }
  return lines
}

const PAT = new RegExp(`^\\s*${PREFIJO_INGRESO}\\s?((?:\\d\\s?){7}\\d)(\\d?)\\s*(.*)$`)

function edadDe(info: string) {
  const m =
    info.match(/(?:^|\s)(\d{1,3})(?=\s+\d{3,5}\s+[A-Za-z])/) ||
    info.match(/(?:^|\s)(\d{1,3})(?=\s|$)/)
  return m ? +m[1] : null
}

export function parsePdfLines(cfg: AppConfig, lines: string[]): PdfPatient[] {
  const map = new Map<string, PdfPatient>()
  let cur: PdfPatient | null = null
  let pend: { c?: string; t?: string; d?: Date } | null = null

  const add = (c: string, txt: string, d: Date | null) => {
    if (!cur) return
    cur.all.push(txt)
    const p = findPractice(cfg, c)
    if (p && !cur.pr.some((x) => x.c === p.c && x.f === formatLong(d))) {
      cur.pr.push({ c: p.c, n: p.n, f: formatLong(d) })
    }
  }
  const flush = () => {
    if (pend?.c) add(pend.c, pend.t || '', null)
    pend = null
  }

  for (const line of lines) {
    if (/listado de trabajo|desde:|hasta:|hoja:|^[\s\-_=]*$/i.test(line)) {
      flush()
      continue
    }
    const im = line.match(PAT)
    if (im) {
      flush()
      const id = im[1].replace(/\D/g, '')
      const k = id + im[2]
      cur = map.get(k) || { id, raw: k, edad: edadDe(im[3]), pr: [], all: [] }
      map.set(k, cur)
      continue
    }
    if (!cur) continue

    const dt = dateIn(line)
    const cm0 = line.match(/^\s*(\d[\d ]{0,5}?\d)\s+[A-Za-zÁÉÍÓÚÑáéíóúñ]/)
    const cm = cm0 && ([cm0[0], cm0[1].replace(/ /g, '')] as const)

    if (cm && dt) {
      flush()
      add(cm[1], line.replace(dt.raw, '').replace(/\s+/g, ' ').trim(), dt.d)
      continue
    }
    if (!cm && dt && !line.replace(dt.raw, '').trim()) {
      if (pend?.c) {
        add(pend.c, pend.t || '', dt.d)
        pend = null
      } else pend = { d: dt.d }
      continue
    }
    if (cm && !/^\s*0/.test(cm[1])) {
      const t = line.replace(/\s+/g, ' ').trim()
      if (pend?.d) {
        add(cm[1], t, pend.d)
        pend = null
      } else {
        flush()
        pend = { c: cm[1], t }
      }
      continue
    }
    flush()
  }
  flush()

  const cnt: Record<string, number> = {}
  for (const r of map.values()) cnt[r.id] = (cnt[r.id] || 0) + 1
  for (const r of map.values()) {
    if (cnt[r.id] > 1 && r.raw.length > 8) r.id = r.raw.slice(0, 8) + '-' + r.raw.slice(8)
  }
  return [...map.values()]
}

export function samplesOfPatient(cfg: AppConfig, patient: PdfPatient) {
  const by = new Map<string, { id: string; m: string; cs: string[]; f: string }>()
  for (const x of patient.pr) {
    const p = findPractice(cfg, x.c)
    if (!p) continue
    for (const m of sampleTypesOf(p)) {
      const s = by.get(m) || { id: patient.id, m, cs: [], f: '' }
      if (!s.cs.includes(p.c)) s.cs.push(p.c)
      if (!parseDate(s.f) || (parseDate(x.f) && parseDate(x.f)! < parseDate(s.f)!)) s.f = x.f
      by.set(m, s)
    }
  }
  return [...by.values()]
}

export async function extractLISPdf(
  cfg: AppConfig,
  file: File,
  onProgress?: (msg: string) => void,
): Promise<PdfCache> {
  const lines = await pdfLines(file, onProgress)
  const rows = parsePdfLines(cfg, lines)
  if (!rows.length) {
    throw new Error(
      lines.length
        ? 'No encontré pacientes en el PDF. Los renglones de paciente tienen que empezar con el nº de ingreso (por ejemplo DW11281241).'
        : 'El PDF no tiene texto (parece escaneado o una imagen). Exportalo del LIS como PDF de texto.',
    )
  }
  return { name: file.name, rows }
}

export function pdfPromiseLabel(patient: PdfPatient) {
  if (!patient.pr.length) return '—'
  const dates = patient.pr.map((x) => parseDate(x.f)).filter(Boolean) as Date[]
  if (!dates.length) return '—'
  return formatShort(new Date(Math.min(...dates.map((d) => d.getTime()))))
}
