'use client'

import { useState } from 'react'
import type { RunEntry } from '@/lib/types'

type HistoryViewProps = {
  runs: RunEntry[]
  onClear: () => void
}

export function HistoryView({ runs, onClear }: HistoryViewProps) {
  const [confirm, setConfirm] = useState(false)

  return (
    <section className="content-card">
      <h2>Corridas liberadas (historial)</h2>
      <p className="intro">
        Cada vez que marcás un gel como corrido, sus muestras salen de la lista y quedan acá con la
        fecha. Si después se escanea una de esas muestras, la página avisa que es una repetición. El
        historial se guarda en este navegador.
      </p>
      {runs.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Gel</th>
                <th>Programa</th>
                <th>Muestras</th>
                <th>Ingresos</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((run, index) => (
                <tr key={`${run.d}-${run.gel}-${index}`}>
                  <td>
                    {run.d.split('-').reverse().join('/')} {run.t}
                  </td>
                  <td>{run.gel}</td>
                  <td>{run.prog}</td>
                  <td>{run.n}</td>
                  <td className="ids-cell">{run.ids.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="table-empty">Todavía no se liberó ningún gel.</p>
      )}
      <div className="row-actions">
        <button
          className="secondary-button"
          type="button"
          onClick={() => {
            if (!confirm) {
              setConfirm(true)
              return
            }
            onClear()
            setConfirm(false)
          }}
        >
          {confirm ? 'Tocá de nuevo para borrar todo el historial' : 'Borrar historial'}
        </button>
      </div>
    </section>
  )
}
