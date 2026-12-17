'use client'

import type { AppConfig, PracticeCode } from '@/lib/types'

type ConfigViewProps = {
  cfg: AppConfig
  onChange: (next: AppConfig) => void
  onRestore: () => void
}

export function ConfigView({ cfg, onChange, onRestore }: ConfigViewProps) {
  function updatePractice(index: number, key: keyof PracticeCode, value: string) {
    const p = cfg.p.map((row, i) => (i === index ? { ...row, [key]: value } : row))
    onChange({ ...cfg, p })
  }

  function removePractice(index: number) {
    onChange({ ...cfg, p: cfg.p.filter((_, i) => i !== index) })
  }

  function addPractice() {
    onChange({
      ...cfg,
      p: [...cfg.p, { c: '', n: 'Nueva práctica', a: 'ELP,K,L', m: 'Suero' }],
    })
  }

  return (
    <section className="content-card config-live">
      <h2>Configuración: códigos, antisueros y programas</h2>
      <label className="opt-row">
        <input
          type="checkbox"
          checked={cfg.full !== false}
          onChange={(event) => onChange({ ...cfg, full: event.target.checked })}
        />
        Usar solo geles completos (los geles incompletos se excluyen y se avisa qué muestras quedan
        afuera)
      </label>
      <p className="config-help">
        Cada código lleva sus antisueros y el tipo de muestra. Si un tubo tiene varias prácticas, se
        siembra una sola vez con la unión de sus antisueros. Con 3 antisueros o menos ocupa media
        posición; con 4 a 6, la posición entera. Se guarda en este navegador.
      </p>
      <div className="table-scroll">
        <table className="config-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Práctica</th>
              <th>Antisueros</th>
              <th>Muestra</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {cfg.p.map((practice, index) => (
              <tr key={`${practice.c}-${index}`}>
                <td>
                  <input
                    value={practice.c}
                    aria-label="Código"
                    onChange={(event) => updatePractice(index, 'c', event.target.value.trim())}
                  />
                </td>
                <td>
                  <input
                    value={practice.n}
                    aria-label="Práctica"
                    onChange={(event) => updatePractice(index, 'n', event.target.value)}
                  />
                </td>
                <td>
                  <input
                    value={practice.a}
                    aria-label="Antisueros"
                    onChange={(event) => updatePractice(index, 'a', event.target.value)}
                  />
                </td>
                <td>
                  <input
                    value={practice.m}
                    aria-label="Muestra"
                    onChange={(event) => updatePractice(index, 'm', event.target.value)}
                  />
                </td>
                <td>
                  <button className="remove-button" type="button" onClick={() => removePractice(index)}>
                    Quitar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row-actions">
        <button className="secondary-button" type="button" onClick={addPractice}>
          Agregar código
        </button>
        <button className="secondary-button" type="button" onClick={onRestore}>
          Restaurar valores iniciales
        </button>
      </div>
      <div className="config-fields">
        <label>
          Programa del equipo por muestra
          <input
            value={cfg.prog}
            onChange={(event) => onChange({ ...cfg, prog: event.target.value })}
          />
        </label>
        <label>
          Últimos 3 dígitos del tubo por muestra
          <input
            value={cfg.suf}
            onChange={(event) => onChange({ ...cfg, suf: event.target.value })}
          />
        </label>
        <label>
          Antisueros disponibles, en el orden de las calles
          <input
            value={cfg.ant}
            onChange={(event) => onChange({ ...cfg, ant: event.target.value })}
          />
        </label>
      </div>
    </section>
  )
}
