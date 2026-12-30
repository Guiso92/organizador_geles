'use client'

import { useMemo, useRef, useState } from 'react'
import { FileUp } from 'lucide-react'
import { sampleTypesOf } from '@/lib/config/helpers'
import { formatLong, parseDate } from '@/lib/samples/dates'
import { pdfPromiseLabel, samplesOfPatient } from '@/lib/samples/extract-lis-pdf'
import { cleanId, historyKey, sampleKey } from '@/lib/samples/identifiers'
import { createEmptySample } from '@/lib/samples/serialize'
import type {
  AppConfig,
  GelOrder,
  HistEntry,
  PdfCache,
  WorkFilters,
  WorkSample,
} from '@/lib/types'

type PdfViewProps = {
  cfg: AppConfig
  pdf: PdfCache | null
  filters: WorkFilters
  samples: WorkSample[]
  hist: Record<string, HistEntry[]>
  orderChosen: boolean
  message: string
  onMessage: (msg: string) => void
  onFilters: (flt: WorkFilters) => void
  onOrder: (order: GelOrder) => void
  onPdfLoaded: (pdf: PdfCache) => void
  onArmAll: () => void
  onAddSample: (sample: WorkSample) => Promise<void>
  onRawChange: (text: string) => Promise<void>
  onClear: () => Promise<void>
  onImportPdf: (file: File) => Promise<void>
  rawText: string
}

const ORDER_OPTIONS: { value: GelOrder; label: string }[] = [
  { value: 'listado', label: 'Como viene en el listado (PDF), paciente por paciente' },
  {
    value: 'fecha',
    label:
      'Por fecha de promesa (la más próxima primero) y, en la misma fecha, por nº de ingreso de menor a mayor',
  },
  { value: 'ingreso', label: 'Por nº de ingreso, de menor a mayor' },
  { value: 'escaneo', label: 'Como se escanean los tubos (el primero escaneado, primero)' },
]

export function PdfView({
  cfg,
  pdf,
  filters,
  samples,
  hist,
  orderChosen,
  message,
  onMessage,
  onFilters,
  onOrder,
  onArmAll,
  onAddSample,
  onRawChange,
  onClear,
  onImportPdf,
  rawText,
}: PdfViewProps) {
  const [draftCode, setDraftCode] = useState(0)
  const [draftSample, setDraftSample] = useState('Suero')
  const [draftId, setDraftId] = useState('')
  const [draftDate, setDraftDate] = useState('')
  const [draftPriority, setDraftPriority] = useState(false)
  const [manualMsg, setManualMsg] = useState('')
  const [needOrder, setNeedOrder] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [rawDraft, setRawDraft] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const practice = cfg.p[draftCode]
  const sampleOptions = useMemo(() => (practice ? sampleTypesOf(practice) : []), [practice])

  const activeFilters = [filters.i && 'ingresos', filters.d && 'fecha', (filters.a || filters.b) && 'rango', filters.p && 'prioridad'].filter(Boolean)

  async function handlePdfFile(file: File | undefined) {
    if (!file) return
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      onMessage('Elegí un archivo PDF.')
      return
    }
    setNeedOrder(false)
    await onImportPdf(file)
  }

  async function handleManualAdd() {
    const id = cleanId(draftId) || draftId.trim()
    const p = cfg.p[draftCode]
    const m = draftSample || sampleOptions[0]
    if (!id) {
      setManualMsg('Falta el número de ingreso.')
      return
    }
    if (!p || !m) {
      setManualMsg('Elegí una práctica y muestra válidas.')
      return
    }
    const exists =
      samples.some((s) => sampleKey(s.id) === sampleKey(id) && s.sample.toLowerCase() === m.toLowerCase() && !s.repetition) ||
      !!hist[historyKey(id, m)]
    const sample = createEmptySample({
      id,
      sample: m,
      codes: [p.c],
      date: parseDate(draftDate) ? formatLong(parseDate(draftDate)!) : '',
      priority: draftPriority,
      repetition: exists,
    })
    await onAddSample(sample)
    setManualMsg(
      `Agregado: ${id} · ${m} · ${p.c}${exists ? ' (como repetición)' : ''}${draftPriority ? ' · con prioridad' : ''}.`,
    )
    setDraftId('')
    setDraftDate('')
    setDraftPriority(false)
  }

  return (
    <div className="pdf-tab">
      <section className="content-card">
        <h2>Adjuntar el PDF del listado</h2>
        <p className="intro">El «Listado de trabajo por sección/paciente» del LIS.</p>
        <div
          className={`pdf-dropzone${dragging ? ' dragging' : ''}${pdf ? ' loaded' : ''}`}
          role="button"
          tabIndex={0}
          aria-label="Subir PDF"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              fileInputRef.current?.click()
            }
          }}
          onDragEnter={(event) => {
            event.preventDefault()
            event.stopPropagation()
            setDragging(true)
          }}
          onDragOver={(event) => {
            event.preventDefault()
            event.stopPropagation()
            setDragging(true)
          }}
          onDragLeave={(event) => {
            event.preventDefault()
            event.stopPropagation()
            if (!event.currentTarget.contains(event.relatedTarget as Node)) {
              setDragging(false)
            }
          }}
          onDrop={async (event) => {
            event.preventDefault()
            event.stopPropagation()
            setDragging(false)
            await handlePdfFile(event.dataTransfer.files?.[0])
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            aria-hidden="true"
            tabIndex={-1}
            className="pdf-file-input"
            onChange={async (event) => {
              const input = event.currentTarget
              await handlePdfFile(input.files?.[0])
              input.value = ''
            }}
          />
          <div className="pdf-drop-icon">
            <FileUp size={22} />
          </div>
          <div className="pdf-drop-copy">
            <b>{pdf ? pdf.name : 'Arrastrá el PDF acá'}</b>
            <span>
              {pdf
                ? 'Podés soltar otro archivo para reemplazarlo'
                : 'o hacé clic para elegirlo desde tu equipo'}
            </span>
          </div>
          <span className="primary-button pdf-drop-button">Elegir PDF</span>
        </div>
        {message && <p className="msg-line">{message}</p>}

        <section className={`filter-box${activeFilters.length ? ' on' : ''}`}>
          <h2>
            Filtros{' '}
            {activeFilters.length > 0 && (
              <span className="filter-pill">Activos: {activeFilters.join(', ')}</span>
            )}
          </h2>
          <div className="filter-grid">
            <label>
              Números de ingreso
              <input
                value={filters.i || ''}
                placeholder="Ej.: 11281241, 11281957"
                onChange={(event) => onFilters({ ...filters, i: event.target.value })}
              />
            </label>
            <label>
              Fecha de promesa
              <input
                type="date"
                value={filters.d || ''}
                onChange={(event) => onFilters({ ...filters, d: event.target.value })}
              />
            </label>
            <label>
              Desde
              <input
                type="date"
                value={filters.a || ''}
                onChange={(event) => onFilters({ ...filters, a: event.target.value })}
              />
            </label>
            <label>
              Hasta
              <input
                type="date"
                value={filters.b || ''}
                onChange={(event) => onFilters({ ...filters, b: event.target.value })}
              />
            </label>
            <label className="priority-label">
              <input
                type="checkbox"
                checked={!!filters.p}
                onChange={(event) => onFilters({ ...filters, p: event.target.checked })}
              />
              Solo con prioridad
            </label>
            <button className="secondary-button" type="button" onClick={() => onFilters({})}>
              Quitar filtros
            </button>
          </div>
        </section>

        <div className={`order-box${needOrder ? ' need' : ''}`}>
          <h3>Antes de armar los geles: elegí cómo ordenarlos</h3>
          {ORDER_OPTIONS.map((option) => (
            <label className="opt-row" key={option.value}>
              <input
                type="radio"
                name="ord1"
                value={option.value}
                checked={orderChosen && cfg.order === option.value}
                onChange={() => {
                  setNeedOrder(false)
                  onOrder(option.value)
                }}
              />
              {option.label}
            </label>
          ))}
          <p className="intro">Las muestras con prioridad van siempre primero.</p>
        </div>

        <div className="row-actions">
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              if (!pdf) {
                onMessage('Primero subí el PDF.')
                return
              }
              if (!orderChosen) {
                setNeedOrder(true)
                onMessage('Elegí primero cómo ordenar los geles.')
                return
              }
              onArmAll()
            }}
          >
            Armar los geles con todas las del PDF
          </button>
          {orderChosen && <b className="order-note">Orden: {cfg.order}</b>}
        </div>

        {pdf && (
          <details open className="pdf-preview">
            <summary>Lo que se leyó del PDF</summary>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Ingreso</th>
                    <th>Edad</th>
                    <th>Prácticas para el gel</th>
                    <th>Muestras</th>
                    <th>Promesa</th>
                  </tr>
                </thead>
                <tbody>
                  {pdf.rows.map((row) => (
                    <tr key={row.raw}>
                      <td>{row.id}</td>
                      <td>{row.edad != null ? row.edad : '—'}</td>
                      <td>
                        {row.pr.length
                          ? row.pr.map((x) => (
                              <div key={`${x.c}-${x.f}`}>
                                {x.c} {x.n}
                              </div>
                            ))
                          : 'ninguna'}
                      </td>
                      <td>{samplesOfPatient(cfg, row).map((s) => s.m).join(' + ') || '—'}</td>
                      <td>{pdfPromiseLabel(row)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </section>

      <section className="content-card">
        <h2>Lista de muestras · agregar a mano</h2>
        <div className="manual-box">
          <div className="sample-form manual-form">
            <label>
              Ingreso
              <input value={draftId} onChange={(event) => setDraftId(event.target.value)} placeholder="Nº de ingreso" />
            </label>
            <label>
              Práctica
              <select
                value={draftCode}
                onChange={(event) => {
                  const index = Number(event.target.value)
                  setDraftCode(index)
                  const next = sampleTypesOf(cfg.p[index] || { m: 'Suero', c: '', n: '', a: '' })
                  setDraftSample(next[0] || 'Suero')
                }}
              >
                {cfg.p.map((p, index) => (
                  <option key={`${p.c}-${index}`} value={index}>
                    {p.c} {p.n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Muestra
              <select value={draftSample} onChange={(event) => setDraftSample(event.target.value)}>
                {sampleOptions.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <label>
              Promesa
              <input
                value={draftDate}
                onChange={(event) => setDraftDate(event.target.value)}
                placeholder="dd/mm/aaaa"
              />
            </label>
            <label className="priority-label">
              <input
                type="checkbox"
                checked={draftPriority}
                onChange={(event) => setDraftPriority(event.target.checked)}
              />
              Prioridad
            </label>
            <button className="secondary-button" type="button" onClick={handleManualAdd}>
              Agregar
            </button>
          </div>
          {manualMsg && <p className="msg-line">{manualMsg}</p>}
        </div>

        <details className="raw-list">
          <summary>Ver o editar la lista de muestras</summary>
          <textarea
            value={rawDraft ?? rawText}
            spellCheck={false}
            aria-label="Lista de muestras"
            onChange={(event) => setRawDraft(event.target.value)}
            onBlur={() => {
              if (rawDraft != null && rawDraft !== rawText) onRawChange(rawDraft)
              setRawDraft(null)
            }}
          />
          <div className="row-actions">
            <button className="secondary-button" type="button" onClick={onClear}>
              Vaciar lista
            </button>
          </div>
        </details>
      </section>
    </div>
  )
}
