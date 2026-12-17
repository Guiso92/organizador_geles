const ISO = /\b(\d{4})\s*-\s*(\d{1,2})\s*-\s*(\d{1,2})(?:[ T]+(\d{1,2}):(\d{2}))?/
const DMY = /\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b(?:\s+(\d{1,2}):(\d{2}))?/

export function dateIn(value: string) {
  const s = String(value || '')
  let m = s.match(ISO)
  let y: number
  let mo: number
  let d: number
  if (m) {
    y = +m[1]
    mo = +m[2]
    d = +m[3]
  } else {
    m = s.match(DMY)
    if (!m) return null
    y = +m[3]
    if (y < 100) y += 2000
    mo = +m[2]
    d = +m[1]
  }
  const date = new Date(y, mo - 1, d, +(m[4] || 0), +(m[5] || 0))
  if (isNaN(date.getTime()) || mo > 12 || d > 31) return null
  return { d: date, raw: m[0] }
}

export function parseDate(value: string) {
  return dateIn(value)?.d ?? null
}

export function pad2(n: number) {
  return String(n).padStart(2, '0')
}

export function formatShort(d: Date | null) {
  if (!d) return ''
  return (
    pad2(d.getDate()) +
    '/' +
    pad2(d.getMonth() + 1) +
    (d.getHours() || d.getMinutes() ? ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) : '')
  )
}

export function formatLong(d: Date | null) {
  if (!d) return ''
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export function todayStart() {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

export function dayStart(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x.getTime()
}
