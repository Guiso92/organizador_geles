import { ANTISERA_GLYPHS, DEFAULT_CONFIG, FULL_LANES, HALF_LANES } from '@/lib/config/defaults'
import type { AppConfig, PracticeCode } from '@/lib/types'

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function norm(value: string) {
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function pairs(str: string) {
  const out: Record<string, string> = {}
  for (const part of String(str || '').split(';')) {
    const [k, v] = part.split('=')
    if (k && v) out[norm(k)] = v.trim()
  }
  return out
}

export function findPractice(cfg: AppConfig, code: string) {
  return cfg.p.find((p) => p.c === String(code).trim())
}

export function sampleTypesOf(practice: PracticeCode) {
  return String(practice.m)
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
}

export function antiseraOf(practice: PracticeCode) {
  return String(practice.a)
    .toUpperCase()
    .split(/[ ,;]+/)
    .filter(Boolean)
}

export function progOf(cfg: AppConfig, sample: string) {
  return pairs(cfg.prog)[norm(sample)] || sample
}

export function availableSamples(cfg: AppConfig) {
  const list: string[] = []
  for (const practice of cfg.p) {
    for (const sample of sampleTypesOf(practice)) {
      if (!list.includes(sample)) list.push(sample)
    }
  }
  const order = ['suero', 'orina', 'lcr']
  return list.sort((a, b) => {
    const ai = order.indexOf(norm(a))
    const bi = order.indexOf(norm(b))
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi)
  })
}

export function tubeSample(cfg: AppConfig, value: string) {
  const raw = String(value).replace(/\D/g, '')
  if (!(raw.length === 12 && raw[0] === '1')) return null
  const suffix = raw.slice(9)
  const map = pairs(cfg.suf)
  for (const key in map) {
    if (map[key].split(',').map((t) => t.trim()).includes(suffix)) {
      return availableSamples(cfg).find((m) => norm(m) === key) || key
    }
  }
  return null
}

export function glyph(antiserum: string) {
  return ANTISERA_GLYPHS[antiserum] || antiserum
}

export function patText(pattern: string[]) {
  return pattern.map(glyph).join(' ')
}

export function patOf(cfg: AppConfig, list: string[]) {
  const order = String(cfg.ant || 'ELP,G,A,M,K,L')
    .toUpperCase()
    .split(/[ ,;+]+/)
    .filter(Boolean)
  const unique = [...new Set(list.map((x) => x.toUpperCase()))]
  unique.sort((a, b) => {
    const ai = order.indexOf(a)
    const bi = order.indexOf(b)
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.localeCompare(b)
  })
  if (unique.every((x) => (HALF_LANES as readonly string[]).includes(x))) return [...HALF_LANES]
  if (unique.every((x) => (FULL_LANES as readonly string[]).includes(x)) && unique.length > 3) {
    return [...FULL_LANES]
  }
  return unique
}

export function mergeConfig(stored: Partial<AppConfig> | null | undefined): AppConfig {
  const base = clone(DEFAULT_CONFIG)
  const merged = Object.assign(base, stored || {}) as AppConfig
  if (merged.v !== 8) {
    merged.order = 'listado'
    merged.v = 8
    for (const def of DEFAULT_CONFIG.p) {
      if (!merged.p.some((x) => x.c === def.c)) merged.p.push(clone(def))
    }
  }
  return merged
}
