import { norm } from '@/lib/config/helpers'

export const PREFIJO_INGRESO = '(?:[A-Za-z]{2}|\\d[A-Za-z]|[A-Za-z]\\d)'

const PREFIJO = new RegExp(`^\\s*${PREFIJO_INGRESO}\\s?(?=\\d{8})`)

export function cleanId(value: string) {
  const s = String(value).replace(PREFIJO, '')
  if (/^\s*\d{8}-\d+\s*$/.test(s)) return s.trim()
  const raw = s.replace(/\D/g, '')
  if (raw.length === 12 && raw[0] === '1') return raw.slice(1, 9)
  const digits = raw.replace(/^0+/, '')
  return digits.length > 8 ? digits.slice(0, 8) : digits
}

export function sampleKey(id: string) {
  return cleanId(id) || norm(id)
}

export function tubeKey(id: string, sample: string) {
  return `${sampleKey(id)}|${norm(sample)}`
}

export function historyKey(id: string, sample: string) {
  return tubeKey(id, sample)
}

export function ingresoNumber(id: string) {
  const digits = String(id).replace(/\D/g, '')
  return (parseInt(digits.slice(0, 8), 10) || 0) + (digits.length > 8 ? (parseInt(digits.slice(8), 10) || 0) / 1000 : 0)
}
