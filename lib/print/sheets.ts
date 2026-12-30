import { FULL_LANES } from '@/lib/config/defaults'
import { patText } from '@/lib/config/helpers'
import { sampleKey } from '@/lib/samples/identifiers'
import type { AppConfig, LocationEntry, PdfCache } from '@/lib/types'

function pdfIdx(pdf: PdfCache | null, id: string) {
  if (!pdf) return 1e9
  const i = pdf.rows.findIndex((x) => sampleKey(x.id) === sampleKey(id))
  return i < 0 ? 1e9 : i
}

export function buildLoadSheetsHtml(
  cfg: AppConfig,
  locations: LocationEntry[],
  pdf: PdfCache | null,
) {
  const gels = new Map<number, LocationEntry[]>()
  for (const e of locations) {
    if (e.excl || e.gel == null || e.r.disc) continue
    if (!gels.has(e.gel)) gels.set(e.gel, [])
    gels.get(e.gel)!.push(e)
  }
  if (!gels.size) return ''

  const orderLabel =
    ({ listado: 'orden del listado', escaneo: 'orden de escaneo', ingreso: 'nº de ingreso', fecha: 'fecha de promesa' } as const)[
      cfg.order
    ] || ''

  let h = ''
  for (const [g, es] of gels) {
    const byPos: Record<number, LocationEntry[]> = {}
    for (const e of es) {
      if (e.pos == null) continue
      ;(byPos[e.pos] = byPos[e.pos] || []).push(e)
    }
    const colT = [0, 1, 2].map((c) => {
      const e = es.find((x) => x.pos != null && (x.pos - 1) % 3 === c)
      if (!e) return '—'
      return e.half != null
        ? `${patText(e.ln)} · ${patText(e.ln)} (2 muestras)`
        : (e.ln.join(' ') === FULL_LANES.join(' ') ? 'Completa: ' : '') + patText(e.ln)
    })
    const cell = (p: number) => {
      const x = (byPos[p] || []).sort((a, b) => (a.half || 0) - (b.half || 0))
      if (!x.length) return `<div class="c v"><div class="p">Posición ${p}</div>vacía</div>`
      const partida = x[0].half != null
      const lugares = partida ? [0, 1].map((lado) => x.find((e) => e.half === lado)) : [x[0]]
      return `<div class="c${partida ? ' two' : ''}"><div class="p">Posición ${p}</div>${lugares
        .map((e, lado) => {
          if (!e) return `<div class="libre">${lado ? 'derecha' : 'izquierda'} vacía</div>`
          const nl =
            cfg.order === 'listado' && pdf && pdfIdx(pdf, e.r.id) < 1e9
              ? `n.º ${pdfIdx(pdf, e.r.id) + 1} del listado · `
              : ''
          return `<div><div class="i">${e.r.id}<small>${nl}${e.r.m}${
            partida || e.cl.includes(',') ? ` · calles ${e.cl}` : ''
          }${e.r.pri ? ' · PRIORIDAD' : ''}${e.r.rep ? ' · REPETICIÓN' : ''}</small></div></div>`
        })
        .join('')}</div>`
    }
    const rows = [7, 8, 9, 4, 5, 6, 1, 2, 3]
    h += `<div class="hj"><h2>Gel ${g} · ${es[0].prog}${es[0].incompleto ? ' · INCOMPLETO' : ''}</h2><p class="sub">Programa del equipo: <b>${es[0].prog}</b> · ${es.length} muestras · ${orderLabel} · ${new Date().toLocaleDateString('es-AR')}</p>
<div class="g">${colT.map((t, c) => `<div class="ch">Col. ${c + 1}: ${t}</div>`).join('')}</div>
<div class="g">${rows.map(cell).join('')}</div><div class="ab">▲ arriba · fila de abajo = posiciones 1-2-3 (como en el gel)</div>
<table><thead><tr><th>Lugar gradilla</th><th>Posición</th><th>Ingreso</th><th>Muestra</th><th>Calles / antisueros</th><th>Cargado</th></tr></thead><tbody>
${[...es]
  .sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0) || (a.half || 0) - (b.half || 0))
  .map(
    (e, k) =>
      `<tr><td>${e.rk || k + 1}</td><td>${e.pos}${e.half != null ? (e.half ? ' (derecha)' : ' (izquierda)') : ''}</td><td><b>${e.r.id}</b></td><td>${e.r.m}</td><td>${e.cl}: ${patText(e.ln)}</td><td><span class="bx"></span></td></tr>`,
  )
  .join('')}
</tbody></table></div>`
  }
  return h
}

export function buildValidationSheetsHtml(
  locations: LocationEntry[],
  pdf: PdfCache | null,
) {
  const rack = locations
    .filter((e) => !e.excl && !e.r.disc && e.gel != null)
    .sort((a, b) => (a.gel ?? 0) - (b.gel ?? 0) || (a.rk ?? 0) - (b.rk ?? 0))
  const gels = new Map<number, LocationEntry[]>()
  for (const e of rack) {
    if (e.gel == null) continue
    if (!gels.has(e.gel)) gels.set(e.gel, [])
    gels.get(e.gel)!.push(e)
  }
  if (!gels.size) return ''

  let h = ''
  for (const [g, es] of gels) {
    h += `<div class="hj hv"><h2>Validación · Gel ${g} · ${es[0].prog}</h2><p class="sub">${es.length} muestras · en el orden del gel (posición 1 a 9) · ${new Date().toLocaleDateString('es-AR')}</p>
<table><thead><tr><th>Lugar</th><th>Pos.</th><th>Ingreso</th><th>N.º listado</th><th>Muestra</th><th style="width:34%">Prácticas solicitadas</th><th>Edad</th><th style="width:26%">Resultado</th><th>✓</th></tr></thead><tbody>
${es
  .map((e) => {
    const p = pdf?.rows.find((x) => sampleKey(x.id) === sampleKey(e.r.id))
    const nl = pdf && pdfIdx(pdf, e.r.id) < 1e9 ? pdfIdx(pdf, e.r.id) + 1 : ''
    return `<tr><td>${e.rk}</td><td>${e.pos}${e.half != null ? (e.half ? ' d' : ' i') : ''}</td><td><b>${e.r.id}</b></td><td>${nl}</td><td>${e.r.m}${e.r.rep ? ' (rep.)' : ''}</td><td class="pr">${e.r.ps.map((pr) => `${pr.c} ${pr.n}`).join('<br>')}</td><td>${p?.edad != null ? p.edad : ''}</td><td></td><td><span class="bx"></span></td></tr>`
  })
  .join('')}
</tbody></table></div>`
  }
  return h
}

export function downloadHtmlDocument(filename: string, html: string) {
  const styles = [...document.querySelectorAll('style')].map((y) => y.textContent).join('\n')
  const doc = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${filename}</title><style>${styles}\n#hojas{display:block}</style></head><body><div id="hojas">${html}</div><script>window.onload=()=>window.print()<\/script></body></html>`
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([doc], { type: 'text/html' }))
  a.download = filename + '-' + new Date().toISOString().slice(0, 10) + '.html'
  document.body.appendChild(a)
  a.click()
  a.remove()
}
