import {
  antiseraOf,
  availableSamples,
  findPractice,
  norm,
  patOf,
  progOf,
} from '@/lib/config/helpers'
import { parseDate } from '@/lib/samples/dates'
import { cleanId, sampleKey } from '@/lib/samples/identifiers'
import type { AppConfig, ParsedRow, WorkSample } from '@/lib/types'

export function parseSamples(cfg: AppConfig, samples: WorkSample[]) {
  const rows: ParsedRow[] = []
  const bad: string[] = []
  const dup: string[] = []
  const seen = new Set<string>()
  const sampleNames = availableSamples(cfg)

  samples.forEach((sample, i) => {
    const id = cleanId(sample.id) || sample.id.trim()
    if (!id) return

    const m = sampleNames.find((name) => norm(name) === norm(sample.sample))
    if (!m) {
      bad.push(`línea ${i + 1}: muestra «${sample.sample || ''}»`)
      return
    }

    const cs = sample.codes.map((c) => String(c).trim()).filter(Boolean)
    const ps = cs.map((c) => findPractice(cfg, c)).filter(Boolean) as NonNullable<ReturnType<typeof findPractice>>[]
    if (!cs.length || ps.length !== cs.length) {
      const missing = cs.filter((c) => !findPractice(cfg, c)).join(', ') || 'vacío'
      bad.push(`línea ${i + 1}: código «${missing}»`)
      return
    }

    const antList = sample.antOverride?.length
      ? sample.antOverride
      : ps.flatMap((p) => antiseraOf(p))
    const pat = patOf(cfg, antList)
    if (pat.length > 6) {
      bad.push(`línea ${i + 1}: más de 6 antisueros (${pat.join(' ')})`)
      return
    }

    const half = pat.length <= 3
    const pk = pat.join(' ')
    const k = sampleKey(id) + '|' + norm(m) + (sample.repetition ? '|r' : '')
    if (seen.has(k)) dup.push(`${id} (${m})`)
    seen.add(k)

    rows.push({
      uid: sample.uid,
      i,
      id,
      m,
      prog: progOf(cfg, m),
      cs,
      ps,
      fe: sample.date ? parseDate(sample.date) : null,
      half,
      pat,
      pk,
      ov: !!sample.antOverride?.length,
      pri: sample.priority,
      rep: sample.repetition,
      disc: sample.discarded,
    })
  })

  return { rows, bad, dup }
}
