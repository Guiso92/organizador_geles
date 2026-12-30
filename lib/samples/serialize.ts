import { formatLong, parseDate } from '@/lib/samples/dates'
import { tubeKey } from '@/lib/samples/identifiers'
import { nuevoUid } from '@/lib/samples/uid'
import type { WorkSample } from '@/lib/types'

export function createEmptySample(overrides: Partial<WorkSample> = {}): WorkSample {
  return {
    id: '',
    sample: 'Suero',
    codes: [],
    date: '',
    priority: false,
    repetition: false,
    discarded: false,
    antOverride: null,
    scanIndex: null,
    ...overrides,
    uid: overrides.uid || nuevoUid(),
  }
}

export function lineFor(sample: WorkSample, extraFlags: string[] = []) {
  const flags = [
    ...extraFlags,
    sample.priority ? 'PRIORIDAD' : '',
    sample.repetition ? 'REPETICION' : '',
    sample.discarded ? 'DESCARTADA' : '',
    sample.antOverride?.length ? `ANT=${sample.antOverride.join('+')}` : '',
  ].filter(Boolean)
  return [sample.id, sample.sample, sample.codes.join('+'), sample.date || '', ...flags]
    .filter(Boolean)
    .join('\t')
}

export function samplesToText(samples: WorkSample[]) {
  return samples.map((sample) => lineFor(sample)).join('\n')
}

export function parseWorkline(line: string): WorkSample | null {
  if (!line.trim()) return null
  const fields = line.split(/\t|;/).map((x) => x.trim()).filter(Boolean)
  if (!fields.length) return null

  let date = ''
  let antOverride: string[] | null = null
  const flags = { prioridad: false, repeticion: false, descartada: false }

  const rest = fields.slice(1).filter((x) => {
    const n = x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    if (['prioridad', 'repeticion', 'descartada'].includes(n)) {
      flags[n as keyof typeof flags] = true
      return false
    }
    const ant = x.match(/^ANT\s*=\s*(.+)$/i)
    if (ant) {
      antOverride = ant[1].split(/[+,\s]+/).filter(Boolean)
      return false
    }
    if (!date && parseDate(x)) {
      date = formatLong(parseDate(x)!)
      return false
    }
    return true
  })

  const id = fields[0]
  const sample = rest[0] || 'Suero'
  const codes = String(rest.slice(1).join('+'))
    .split(/[+\s,]+/)
    .filter(Boolean)

  return {
    uid: nuevoUid(),
    id,
    sample,
    codes,
    date,
    priority: flags.prioridad,
    repetition: flags.repeticion,
    discarded: flags.descartada,
    antOverride,
    scanIndex: null,
  }
}

export function textToSamples(text: string, previous: WorkSample[] = []): WorkSample[] {
  const rows = text
    .split(/\r?\n/)
    .map(parseWorkline)
    .filter((row): row is WorkSample => !!row)

  const uids: (string | null)[] = rows.map(() => null)
  const used = new Set<string>()
  const claim = (matches: (row: WorkSample, candidate: WorkSample, rowIndex: number, index: number) => boolean) => {
    rows.forEach((row, rowIndex) => {
      if (uids[rowIndex]) return
      const found = previous.find(
        (candidate, index) => !used.has(candidate.uid) && matches(row, candidate, rowIndex, index),
      )
      if (!found) return
      uids[rowIndex] = found.uid
      used.add(found.uid)
    })
  }

  claim((row, candidate) => lineFor(row) === lineFor(candidate))
  claim(
    (row, candidate) =>
      tubeKey(row.id, row.sample) === tubeKey(candidate.id, candidate.sample) &&
      row.repetition === candidate.repetition,
  )
  if (rows.length === previous.length) claim((_row, _candidate, rowIndex, index) => rowIndex === index)

  return rows.map((row, index) => ({ ...row, uid: uids[index] ?? row.uid }))
}
