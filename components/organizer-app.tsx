'use client'

import { useEffect, useMemo, useState } from 'react'
import { ConfigView } from '@/components/config/config-view'
import { EditSampleDialog } from '@/components/edit/edit-sample-dialog'
import { GelsView } from '@/components/gels/gels-view'
import { HelpView } from '@/components/help/help-view'
import { HistoryView } from '@/components/history/history-view'
import { AppShell } from '@/components/layout/app-shell'
import { PatientListView } from '@/components/list/patient-list-view'
import { PdfView } from '@/components/pdf/pdf-view'
import { LoadingPanel } from '@/components/ui/loading-panel'
import { Notice } from '@/components/ui/notice'
import { useConfig } from '@/hooks/use-config'
import { useHistory } from '@/hooks/use-history'
import { useLocalJson } from '@/hooks/use-local-json'
import { useSamples } from '@/hooks/use-samples'
import { STORAGE_KEYS } from '@/lib/config/defaults'
import { norm, patOf, patText, tubeSample } from '@/lib/config/helpers'
import { loadString, saveString } from '@/lib/config/storage'
import { formatCell } from '@/lib/samples/positions'
import { buildLocations } from '@/lib/samples/build-locations'
import { extractLISPdf, samplesOfPatient } from '@/lib/samples/extract-lis-pdf'
import { filterOk, filtersActive } from '@/lib/samples/filters'
import { historyKey, sampleKey, tubeKey } from '@/lib/samples/identifiers'
import { packRows } from '@/lib/samples/pack'
import { parseSamples } from '@/lib/samples/parse-rows'
import { createEmptySample, samplesToText, textToSamples } from '@/lib/samples/serialize'
import {
  buildLoadSheetsHtml,
  buildValidationSheetsHtml,
  downloadHtmlDocument,
} from '@/lib/print/sheets'
import type {
  GelOrder,
  LocationEntry,
  PdfCache,
  TabId,
  WorkFilters,
  WorkSample,
} from '@/lib/types'

export function OrganizerApp() {
  const { cfg, ready: cfgReady, save: saveCfg, setOrder, restoreDefaults } = useConfig()
  const { samples, error, isLoading, saveSamples } = useSamples()
  const { hist, runs, releaseGel, clearHistory } = useHistory()
  const { value: filters, setValue: setFilters } = useLocalJson<WorkFilters>(STORAGE_KEYS.flt, {})
  const { value: scanned, setValue: setScanned } = useLocalJson<string[]>(STORAGE_KEYS.scn, [])
  const { value: pdf, setValue: setPdf } = useLocalJson<PdfCache | null>(STORAGE_KEYS.pdf, null)

  const [activeTab, setActiveTab] = useState<TabId>('pdf')
  const [orderChosen, setOrderChosen] = useState(false)
  const [notice, setNotice] = useState('')
  const [pdfMessage, setPdfMessage] = useState('')
  const [scanMessage, setScanMessage] = useState('')
  const [scanExtra, setScanExtra] = useState<React.ReactNode>(null)
  const [locateMessage, setLocateMessage] = useState<React.ReactNode>(null)
  const [printMessage, setPrintMessage] = useState('')
  const [copyMessage, setCopyMessage] = useState('')
  const [editIndex, setEditIndex] = useState<number | null>(null)
  const [pendingRelease, setPendingRelease] = useState<number | null>(null)
  const [hitKey, setHitKey] = useState<string | null>(null)
  const [repeatDraft, setRepeatDraft] = useState<{
    id: string
    m: string
    cs: string[]
    f: string
    base: string[]
    selected: string[]
  } | null>(null)

  useEffect(() => {
    const tab = loadString(STORAGE_KEYS.tab)
    if (['pdf', 'geles', 'lista', 'hist', 'ayuda', 'cfg'].includes(tab)) {
      setActiveTab(tab as TabId)
    } else if (pdf) {
      setActiveTab('geles')
    }
  }, [pdf])

  function navigate(tab: TabId) {
    setActiveTab(tab)
    saveString(STORAGE_KEYS.tab, tab)
  }

  const parsed = useMemo(() => parseSamples(cfg, samples), [cfg, samples])
  const filteredRows = useMemo(() => {
    if (!filtersActive(filters)) return parsed.rows
    return parsed.rows.filter((row) => filterOk(filters, row))
  }, [filters, parsed.rows])
  const filteredOut = useMemo(() => {
    if (!filtersActive(filters)) return []
    return parsed.rows.filter((row) => !filterOk(filters, row))
  }, [filters, parsed.rows])

  const programs = useMemo(() => packRows(cfg, filteredRows, pdf), [cfg, filteredRows, pdf])
  const built = useMemo(() => buildLocations(cfg, programs), [cfg, programs])

  const rawText = useMemo(() => samplesToText(samples), [samples])

  function locBox(hits: LocationEntry[]) {
    return (
      <>
        {hits.map((h, index) =>
          h.excl ? (
            <div className="locate-box bad" key={index}>
              <b>Pendiente</b>
              <span>
                {h.r.id} · {h.r.m}: no alcanza para un gel lleno.
              </span>
            </div>
          ) : (
            <div className="locate-box" key={index}>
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
            </div>
          ),
        )}
      </>
    )
  }

  async function importPdf(file: File) {
    setPdfMessage('Abriendo PDF…')
    setOrderChosen(false)
    try {
      const cache = await extractLISPdf(cfg, file, setPdfMessage)
      setPdf(cache)
      const ns = cache.rows.reduce((a, r) => a + samplesOfPatient(cfg, r).length, 0)
      const sin = cache.rows.filter((r) => !r.pr.length).length
      setPdfMessage(
        `${cache.name}: ${cache.rows.length} pacientes leídos, ${ns} muestras para el gel${
          sin ? ` · ${sin} sin prácticas para el gel` : ''
        }.`,
      )
    } catch (err) {
      setPdfMessage(err instanceof Error ? err.message : 'No se pudo leer el PDF.')
    }
  }

  async function armAllFromPdf() {
    if (!pdf) return
    let n = 0
    const next = [...samples]
    for (const row of pdf.rows) {
      for (const s of samplesOfPatient(cfg, row)) {
        const exists = next.some(
          (item) => sampleKey(item.id) === sampleKey(row.id) && norm(item.sample) === norm(s.m) && !item.repetition,
        )
        if (exists) continue
        next.push(
          createEmptySample({
            id: s.id,
            sample: s.m,
            codes: s.cs,
            date: s.f || '',
          }),
        )
        n++
      }
    }
    await saveSamples(next)
    setPdfMessage(`Se agregaron ${n} muestras del PDF.`)
    navigate('geles')
  }

  function inList(id: string, sample: string) {
    return samples.some(
      (item) =>
        sampleKey(item.id) === sampleKey(id) &&
        norm(item.sample) === norm(sample) &&
        !item.repetition,
    )
  }

  async function handleScan(value: string) {
    setScanExtra(null)
    setRepeatDraft(null)
    const k = sampleKey(value)
    const tm = tubeSample(cfg, value)
    const amb = pdf ? pdf.rows.filter((r) => /-/.test(r.id) && r.id.slice(0, 8) === k) : []
    if (amb.length > 1) {
      setScanMessage(
        `${k} coincide con ${amb.length} ingresos del listado: ${amb.map((r) => r.id).join(' y ')}. Escribí cuál es.`,
      )
      return
    }
    const r = pdf?.rows.find((row) => sampleKey(row.id) === k)
    if (!r) {
      setScanMessage(`${value} no está en el listado. Si hay que procesarlo, cargalo en «Agregar a mano».`)
      return
    }
    const all = samplesOfPatient(cfg, r)
    if (!all.length) {
      setScanMessage(`${r.id} está en el listado pero no tiene prácticas para este gel.`)
      return
    }
    let pend = all.filter((s) => !inList(k, s.m))
    if (tm) {
      if (!all.some((s) => s.m === tm)) {
        setScanMessage(
          `${r.id}: es un tubo de ${tm.toLowerCase()}, pero no tiene prácticas de ${tm.toLowerCase()} para el gel.`,
        )
        return
      }
      pend = pend.filter((s) => s.m === tm)
    }
    if (!pend.length) {
      const ms = tm ? [tm] : all.map((x) => x.m)
      setScanned((prev) => [...new Set([...prev, ...ms.map((m) => tubeKey(r.id, m))])])
      const hits = built.locations.filter((l) => sampleKey(l.r.id) === k && ms.includes(l.r.m))
      setScanMessage(`${r.id} · ${ms.join(' y ')}`)
      setScanExtra(locBox(hits))
      return
    }
    const s = pend[0]
    const hh = hist[historyKey(r.id, s.m)]
    if (hh && !samples.some((item) => sampleKey(item.id) === k && norm(item.sample) === norm(s.m) && item.repetition)) {
      const base = patOf(
        cfg,
        s.cs
          .map((c) => cfg.p.find((p) => p.c === c))
          .filter(Boolean)
          .flatMap((p) =>
            String(p!.a)
              .toUpperCase()
              .split(/[ ,;]+/)
              .filter(Boolean),
          ),
      )
      setScanMessage('')
      setRepeatDraft({
        id: r.id,
        m: s.m,
        cs: s.cs,
        f: s.f || '',
        base,
        selected: [...base],
      })
      return
    }
    const nextSamples = [
      ...samples,
      createEmptySample({ id: r.id, sample: s.m, codes: s.cs, date: s.f || '' }),
    ]
    await saveSamples(nextSamples)
    setScanned((prev) => [...new Set([...prev, tubeKey(r.id, s.m)])])
    const nextParsed = parseSamples(cfg, nextSamples)
    const nextRows = filtersActive(filters)
      ? nextParsed.rows.filter((row) => filterOk(filters, row))
      : nextParsed.rows
    const nextBuilt = buildLocations(cfg, packRows(cfg, nextRows, pdf))
    const hits = nextBuilt.locations.filter((l) => sampleKey(l.r.id) === k && l.r.m === s.m)
    setScanMessage(
      `${r.id} · ${s.m}: ${s.cs.join(' + ')}` +
        (pend.length > 1 ? `. También tiene ${pend.slice(1).map((x) => x.m).join(' y ')}: escaneá ese tubo.` : ''),
    )
    setScanExtra(locBox(hits))
  }

  async function confirmRepeat() {
    if (!repeatDraft) return
    const flSelected = repeatDraft.selected
    const override =
      patOf(cfg, flSelected).join('+') !== repeatDraft.base.join('+') ? patOf(cfg, flSelected) : null
    await saveSamples([
      ...samples,
      createEmptySample({
        id: repeatDraft.id,
        sample: repeatDraft.m,
        codes: repeatDraft.cs,
        date: repeatDraft.f,
        repetition: true,
        antOverride: override,
      }),
    ])
    setScanned((prev) => [...new Set([...prev, tubeKey(repeatDraft.id, repeatDraft.m)])])
    setScanMessage(
      `${repeatDraft.id} · ${repeatDraft.m}: agregada como REPETICIÓN (${patText(patOf(cfg, flSelected))}).`,
    )
    setRepeatDraft(null)
  }

  function handleLocate(value: string) {
    setHitKey(null)
    const k = sampleKey(value)
    const tm = tubeSample(cfg, value)
    let hits = built.locations.filter((l) => sampleKey(l.r.id) === k)
    if (tm) hits = hits.filter((h) => h.r.m === tm)
    if (!hits.length) {
      setLocateMessage(
        <div className="locate-box bad">
          <b>{value}</b>
          <span>No está en la distribución. Escanealo primero en «Escanear tubos».</span>
        </div>,
      )
      return
    }
    setLocateMessage(locBox(hits))
    const first = hits[0]
    if (first.pos != null) {
      const key = `q-${first.gid}-${first.pos}`
      setHitKey(key)
      requestAnimationFrame(() => {
        document.getElementById(key)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      })
    }
  }

  async function handleRelease(gel: number) {
    const result = releaseGel(gel, built.locations)
    if (!result.removedIndexes.length) return
    const next = samples.filter((_, index) => !result.removedIndexes.includes(index))
    await saveSamples(next)
    setScanned((prev) => prev.filter((key) => !result.tubeKeys?.includes(key)))
    setPendingRelease(null)
    setPrintMessage(result.message)
  }

  async function printOrDownload(kind: 'carga' | 'val', mode: 'print' | 'download') {
    const html =
      kind === 'val'
        ? buildValidationSheetsHtml(built.locations, pdf)
        : buildLoadSheetsHtml(cfg, built.locations, pdf)
    if (!html) {
      setPrintMessage('No hay geles completos para imprimir.')
      return
    }
    const root = document.getElementById('hojas')
    if (root) root.innerHTML = html
    if (mode === 'print') {
      setPrintMessage('Si no se abrió la ventana de impresión, usá «Descargar».')
      try {
        window.print()
      } catch {
        setPrintMessage('Este navegador no deja imprimir desde acá: usá «Descargar».')
      }
      return
    }
    downloadHtmlDocument(kind === 'val' ? 'hojas-de-validacion' : 'hojas-de-carga', html)
    setPrintMessage('Se descargó el archivo: abrilo y se imprime solo.')
  }

  useEffect(() => {
    if (!repeatDraft) return
    const ant = String(cfg.ant || 'ELP,G,A,M,K,L')
      .toUpperCase()
      .split(/[ ,;+]+/)
      .filter(Boolean)
    setScanExtra(
      <div className="locate-box bad rep-box">
        <b>Ya se procesó</b>
        <span>
          {repeatDraft.id} · {repeatDraft.m}: corrida previamente. ¿Es una repetición?
        </span>
        <div className="rep-ants">
          Antisueros:{' '}
          {ant.map((a) => (
            <label key={a}>
              <input
                type="checkbox"
                checked={repeatDraft.selected.includes(a)}
                onChange={(event) => {
                  setRepeatDraft((prev) => {
                    if (!prev) return prev
                    const selected = event.target.checked
                      ? [...prev.selected, a]
                      : prev.selected.filter((x) => x !== a)
                    return { ...prev, selected }
                  })
                }}
              />{' '}
              {a === 'K' ? 'κ' : a === 'L' ? 'λ' : a}
            </label>
          ))}
        </div>
        <div className="row-actions">
          <button className="primary-button" type="button" onClick={confirmRepeat}>
            Agregar como repetición y reorganizar
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={() => {
              setRepeatDraft(null)
              setScanExtra(null)
            }}
          >
            Cancelar
          </button>
        </div>
      </div>,
    )
  }, [repeatDraft, cfg.ant])

  if (!cfgReady) return <LoadingPanel>Preparando configuración…</LoadingPanel>

  return (
    <AppShell activeTab={activeTab} sampleCount={samples.length} onNavigate={navigate}>
      {error && (
        <Notice
          message="No se pudo conectar con el servicio de sesión. Recargá la página para reintentar."
          variant="error"
        />
      )}
      {notice && <Notice message={notice} onDismiss={() => setNotice('')} />}
      {isLoading ? (
        <LoadingPanel>Preparando sesión de trabajo…</LoadingPanel>
      ) : (
        <>
          {activeTab === 'pdf' && (
            <PdfView
              cfg={cfg}
              pdf={pdf}
              filters={filters}
              samples={samples}
              hist={hist}
              orderChosen={orderChosen}
              message={pdfMessage}
              onMessage={setPdfMessage}
              onFilters={setFilters}
              onOrder={(order: GelOrder) => {
                setOrderChosen(true)
                setOrder(order)
              }}
              onPdfLoaded={setPdf}
              onArmAll={armAllFromPdf}
              onAddSample={async (sample) => {
                await saveSamples([...samples, sample])
              }}
              onRawChange={async (text) => {
                await saveSamples(textToSamples(text))
              }}
              onClear={async () => {
                await saveSamples([])
                setScanned([])
                setPdfMessage('')
              }}
              onImportPdf={importPdf}
              rawText={rawText}
            />
          )}
          {activeTab === 'geles' && (
            <GelsView
              cfg={cfg}
              programs={programs}
              locations={built.locations}
              excluded={built.excluded}
              filteredOut={filteredOut}
              gelCount={built.gelCount}
              emptyLanes={built.emptyLanes}
              bad={parsed.bad}
              dup={parsed.dup}
              scanned={scanned}
              scanMessage={scanMessage}
              locateMessage={locateMessage}
              scanExtra={scanExtra}
              printMessage={printMessage}
              onScan={handleScan}
              onLocate={handleLocate}
              onResetRack={() => setScanned([])}
              onEdit={setEditIndex}
              onReleaseAsk={setPendingRelease}
              onReleaseConfirm={handleRelease}
              onReleaseCancel={() => setPendingRelease(null)}
              pendingRelease={pendingRelease}
              hitKey={hitKey}
              onPrintLoad={() => printOrDownload('carga', 'print')}
              onDownloadLoad={() => printOrDownload('carga', 'download')}
              onPrintVal={() => printOrDownload('val', 'print')}
              onDownloadVal={() => printOrDownload('val', 'download')}
            />
          )}
          {activeTab === 'lista' && (
            <PatientListView
              cfg={cfg}
              locations={[
                ...built.locations,
                ...filteredOut.map((r) => ({
                  r,
                  prog: r.prog,
                  gel: null,
                  gid: 'out',
                  pos: null,
                  c1: 1,
                  c2: r.pat.length,
                  cl: '',
                  ln: r.pat,
                  half: null,
                  excl: true,
                  out: true,
                })),
              ]}
              pdf={pdf}
              gelTsv={built.gelTsv}
              copyMessage={copyMessage}
              onCopy={async (text) => {
                try {
                  await navigator.clipboard.writeText(text)
                  setCopyMessage('Copiado. Se puede pegar en Excel.')
                } catch {
                  setCopyMessage('No se pudo copiar en este navegador.')
                }
              }}
            />
          )}
          {activeTab === 'hist' && <HistoryView runs={runs} onClear={clearHistory} />}
          {activeTab === 'ayuda' && <HelpView />}
          {activeTab === 'cfg' && (
            <ConfigView cfg={cfg} onChange={saveCfg} onRestore={restoreDefaults} />
          )}
        </>
      )}
      {editIndex != null && samples[editIndex] && (
        <EditSampleDialog
          sample={samples[editIndex]}
          index={editIndex}
          onClose={() => setEditIndex(null)}
          onSave={async (index, next) => {
            const copy = [...samples]
            if (next == null) copy.splice(index, 1)
            else copy[index] = next
            await saveSamples(copy)
            setEditIndex(null)
          }}
        />
      )}
    </AppShell>
  )
}
