'use client'

import { useEffect, useMemo, useState } from 'react'
import { ConfigView } from '@/components/config/config-view'
import { EditSampleDialog } from '@/components/edit/edit-sample-dialog'
import { GelsView } from '@/components/gels/gels-view'
import { LocationBoxes, type AvisoUbicacion } from '@/components/gels/location-boxes'
import { RepeatBox, type RepeatDraft } from '@/components/gels/repeat-box'
import { HelpView } from '@/components/help/help-view'
import { HistoryView } from '@/components/history/history-view'
import { AppShell } from '@/components/layout/app-shell'
import { PatientListView } from '@/components/list/patient-list-view'
import { PdfView } from '@/components/pdf/pdf-view'
import { LoadingPanel } from '@/components/ui/loading-panel'
import { Notice } from '@/components/ui/notice'
import { useAcomodo } from '@/hooks/use-acomodo'
import { useConfig } from '@/hooks/use-config'
import { useHistory } from '@/hooks/use-history'
import { useLocalJson } from '@/hooks/use-local-json'
import { useSamples } from '@/hooks/use-samples'
import { STORAGE_KEYS } from '@/lib/config/defaults'
import { norm, patOf, patText, tubeSample } from '@/lib/config/helpers'
import { loadString, saveString } from '@/lib/config/storage'
import type { Acomodo } from '@/lib/acomodo-geles'
import {
  aceptarIncompleto,
  acomodoDe,
  agregarGel,
  armarProgramas,
  completarHuecos,
  destinosPermitidos,
  firmar,
  mismaFirma,
  moverAMano,
  quitarGel,
  reacomodar,
  sincronizar,
  type AcomodoProgramas,
  type Contexto,
} from '@/lib/samples/acomodo-programas'
import { buildLocations } from '@/lib/samples/build-locations'
import { extractLISPdf, samplesOfPatient } from '@/lib/samples/extract-lis-pdf'
import { historyKey, sampleKey, tubeKey } from '@/lib/samples/identifiers'
import { ordenarFilas, type FilasPrograma } from '@/lib/samples/pack'
import { parseSamples } from '@/lib/samples/parse-rows'
import { createEmptySample, samplesToText, textToSamples } from '@/lib/samples/serialize'
import { nuevoUid } from '@/lib/samples/uid'
import {
  buildLoadSheetsHtml,
  buildValidationSheetsHtml,
  downloadHtmlDocument,
} from '@/lib/print/sheets'
import type {
  GelOrder,
  PdfCache,
  TabId,
  WorkFilters,
  WorkSample,
} from '@/lib/types'

export function OrganizerApp() {
  const { cfg, ready: cfgReady, save: saveCfg, setOrder, restoreDefaults } = useConfig()
  const { samples, ready: samplesReady, saveSamples } = useSamples()
  const { hist, runs, recordRun, clearHistory } = useHistory()
  const {
    acomodos,
    firma,
    ready: acomodoReady,
    guardar: guardarAcomodo,
    cambiarAMano,
    deshacer,
    puedeDeshacer,
  } = useAcomodo()
  const { value: filters, setValue: setFilters } = useLocalJson<WorkFilters>(STORAGE_KEYS.flt, {})
  const { value: scanned, setValue: setScanned } = useLocalJson<string[]>(STORAGE_KEYS.scn, [])
  const { value: pdf, setValue: setPdf } = useLocalJson<PdfCache | null>(STORAGE_KEYS.pdf, null)

  const [activeTab, setActiveTab] = useState<TabId>('pdf')
  const [orderChosen, setOrderChosen] = useState(false)
  const [notice, setNotice] = useState('')
  const [pdfMessage, setPdfMessage] = useState('')
  const [scanMessage, setScanMessage] = useState('')
  const [scanAviso, setScanAviso] = useState<AvisoUbicacion | null>(null)
  const [locateAviso, setLocateAviso] = useState<AvisoUbicacion | null>(null)
  const [locateMissing, setLocateMissing] = useState('')
  const [printMessage, setPrintMessage] = useState('')
  const [copyMessage, setCopyMessage] = useState('')
  const [editUid, setEditUid] = useState<string | null>(null)
  const [pendingRelease, setPendingRelease] = useState<string | null>(null)
  const [hitKey, setHitKey] = useState<string | null>(null)
  const [repeatDraft, setRepeatDraft] = useState<RepeatDraft | null>(null)

  useEffect(() => {
    const tab = loadString(STORAGE_KEYS.tab)
    if (['pdf', 'geles', 'lista', 'hist', 'ayuda', 'cfg'].includes(tab)) {
      setActiveTab(tab as TabId)
    }
  }, [])

  function navigate(tab: TabId) {
    setActiveTab(tab)
    saveString(STORAGE_KEYS.tab, tab)
  }

  const parsed = useMemo(() => parseSamples(cfg, samples), [cfg, samples])
  const programas = useMemo(() => ordenarFilas(cfg, parsed.rows, pdf), [cfg, parsed.rows, pdf])
  const { programs, filteredOut } = useMemo(
    () => armarProgramas(acomodos, programas, filters, cfg.full !== false),
    [acomodos, programas, filters, cfg.full],
  )
  const built = useMemo(() => buildLocations(programs), [programs])
  const ready = cfgReady && samplesReady && acomodoReady

  useEffect(() => {
    if (!ready || activeTab === 'pdf' || activeTab === 'cfg') return
    const actual = firmar(programas, filters)
    if (mismaFirma(actual, firma)) return
    guardarAcomodo(sincronizar(acomodos, programas, filters, firma, nuevoUid), actual)
  }, [ready, activeTab, programas, filters, firma, acomodos, guardarAcomodo])

  const rawText = useMemo(() => samplesToText(samples), [samples])

  function guardarLista(
    next: WorkSample[],
    calcular: (filas: FilasPrograma[]) => AcomodoProgramas = (filas) =>
      sincronizar(acomodos, filas, filters, firma, nuevoUid),
  ) {
    const filas = ordenarFilas(cfg, parseSamples(cfg, next).rows, pdf)
    const acomodo = calcular(filas)
    saveSamples(next)
    guardarAcomodo(acomodo, firmar(filas, filters))
    return armarProgramas(acomodo, filas, filters, cfg.full !== false).programs
  }

  function agregarLeida(sample: WorkSample) {
    const completos = new Set(programs.flatMap((p) => p.gels.filter((g) => g.complete).map((g) => g.gid)))
    const next = guardarLista([...samples, sample])
    setScanAviso({
      uids: [sample.uid],
      leido: true,
      cerrados: next.flatMap((p) => p.gels.filter((g) => g.complete && !completos.has(g.gid)).map((g) => g.gid)),
    })
    setScanned((prev) => [...new Set([...prev, tubeKey(sample.id, sample.sample)])])
  }

  function contextoDe(prog: string): Contexto {
    return { prog, filas: programas.find((p) => p.prog === prog)?.filas ?? [], filtros: filters }
  }

  function aplicarAMano(prog: string, next: Acomodo) {
    if (next !== acomodoDe(acomodos, prog)) cambiarAMano(prog, next)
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
    guardarLista(next)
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
    setScanAviso(null)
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
      setScanAviso({ uids: hits.map((h) => h.r.uid), leido: false, cerrados: [] })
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
    agregarLeida(createEmptySample({ id: r.id, sample: s.m, codes: s.cs, date: s.f || '' }))
    setScanMessage(
      `${r.id} · ${s.m}: ${s.cs.join(' + ')}` +
        (pend.length > 1 ? `. También tiene ${pend.slice(1).map((x) => x.m).join(' y ')}: escaneá ese tubo.` : ''),
    )
  }

  async function confirmRepeat() {
    if (!repeatDraft) return
    const flSelected = repeatDraft.selected
    const override =
      patOf(cfg, flSelected).join('+') !== repeatDraft.base.join('+') ? patOf(cfg, flSelected) : null
    agregarLeida(
      createEmptySample({
        id: repeatDraft.id,
        sample: repeatDraft.m,
        codes: repeatDraft.cs,
        date: repeatDraft.f,
        repetition: true,
        antOverride: override,
      }),
    )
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
    setLocateMissing(hits.length ? '' : value)
    setLocateAviso(hits.length ? { uids: hits.map((h) => h.r.uid), leido: false, cerrados: [] } : null)
    if (!hits.length) return
    const first = hits[0]
    if (first.pos != null) {
      const key = `q-${first.gid}-${first.pos}`
      setHitKey(key)
      requestAnimationFrame(() => {
        document.getElementById(key)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      })
    }
  }

  function handleRelease(prog: string, gid: string) {
    const gel = programs.find((p) => p.prog === prog)?.gels.find((g) => g.gid === gid)
    if (!gel || gel.excl || gel.numero == null) return
    const entries = built.locations.filter((e) => e.prog === prog && e.gid === gid)
    const uids = new Set(entries.map((e) => e.r.uid))
    const tubos = new Set(entries.map((e) => tubeKey(e.r.id, e.r.m)))
    const message = recordRun(gel.numero, entries)
    guardarLista(
      samples.filter((sample) => !uids.has(sample.uid)),
      (filas) => quitarGel(acomodos, filas, prog, gid, nuevoUid),
    )
    setScanned((prev) => prev.filter((key) => !tubos.has(key)))
    setPendingRelease(null)
    setPrintMessage(message)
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

  const editSample = samples.find((sample) => sample.uid === editUid)

  if (!ready) return <LoadingPanel>Preparando aplicación…</LoadingPanel>

  return (
    <AppShell activeTab={activeTab} sampleCount={samples.length} onNavigate={navigate}>
      {notice && <Notice message={notice} onDismiss={() => setNotice('')} />}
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
            guardarLista([...samples, sample])
          }}
          onRawChange={async (text) => {
            guardarLista(textToSamples(text, samples))
          }}
          onClear={async () => {
            guardarLista([])
            setScanned([])
            setPdfMessage('')
          }}
          onImportPdf={importPdf}
          rawText={rawText}
        />
      )}
      {activeTab === 'geles' && (
        <GelsView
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
          locateMessage={
            locateAviso ? (
              <LocationBoxes aviso={locateAviso} locations={built.locations} programs={programs} />
            ) : locateMissing ? (
              <div className="locate-box bad">
                <b>{locateMissing}</b>
                <span>No está en la distribución. Escanealo primero en «Escanear tubos».</span>
              </div>
            ) : null
          }
          scanExtra={
            repeatDraft ? (
              <RepeatBox
                draft={repeatDraft}
                antisera={String(cfg.ant || 'ELP,G,A,M,K,L')
                  .toUpperCase()
                  .split(/[ ,;+]+/)
                  .filter(Boolean)}
                onChange={(selected) => setRepeatDraft({ ...repeatDraft, selected })}
                onConfirm={confirmRepeat}
                onCancel={() => setRepeatDraft(null)}
              />
            ) : scanAviso ? (
              <LocationBoxes aviso={scanAviso} locations={built.locations} programs={programs} />
            ) : null
          }
          printMessage={printMessage}
          onScan={handleScan}
          onLocate={handleLocate}
          onResetRack={() => setScanned([])}
          onEdit={setEditUid}
          onReleaseAsk={setPendingRelease}
          onReleaseConfirm={handleRelease}
          onReleaseCancel={() => setPendingRelease(null)}
          pendingRelease={pendingRelease}
          puedeDeshacer={puedeDeshacer}
          destinosDe={(prog, uid) => destinosPermitidos(acomodoDe(acomodos, prog), contextoDe(prog), uid)}
          onMover={(prog, uid, destino) => {
            const result = moverAMano(acomodoDe(acomodos, prog), contextoDe(prog), uid, destino, nuevoUid)
            if (!result.error) aplicarAMano(prog, result.acomodo)
            return result.error
          }}
          onDeshacer={deshacer}
          onGelNuevo={(prog) => aplicarAMano(prog, agregarGel(acomodoDe(acomodos, prog), nuevoUid))}
          onCompletar={(prog) => {
            const result = completarHuecos(acomodoDe(acomodos, prog), contextoDe(prog), nuevoUid)
            if (!result.error) aplicarAMano(prog, result.acomodo)
            return result.error
          }}
          onReacomodar={(prog) => aplicarAMano(prog, reacomodar(contextoDe(prog), nuevoUid))}
          onAceptar={(prog, gid) =>
            aplicarAMano(prog, aceptarIncompleto(acomodoDe(acomodos, prog), contextoDe(prog), gid, nuevoUid))
          }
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
      {editSample && (
        <EditSampleDialog
          key={editSample.uid}
          sample={editSample}
          onClose={() => setEditUid(null)}
          onSave={(next) => {
            guardarLista(
              next
                ? samples.map((sample) => (sample.uid === next.uid ? next : sample))
                : samples.filter((sample) => sample.uid !== editSample.uid),
            )
            setEditUid(null)
          }}
        />
      )}
    </AppShell>
  )
}
