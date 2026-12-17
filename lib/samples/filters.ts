import { dayStart } from '@/lib/samples/dates'
import { sampleKey } from '@/lib/samples/identifiers'
import type { ParsedRow, WorkFilters } from '@/lib/types'

export function filtersActive(flt: WorkFilters) {
  return !!(flt.i || flt.d || flt.a || flt.b || flt.p)
}

export function filterOk(flt: WorkFilters, row: ParsedRow) {
  if (flt.i) {
    const list = String(flt.i)
      .split(/[\s,;]+/)
      .map((x) => sampleKey(x))
      .filter(Boolean)
    if (list.length && !list.includes(sampleKey(row.id))) return false
  }
  const fd0 = row.fe ? dayStart(row.fe) : null
  if (flt.d) {
    const target = dayStart(new Date(flt.d + 'T00:00'))
    if (fd0 !== target) return false
  }
  if (flt.a) {
    const from = dayStart(new Date(flt.a + 'T00:00'))
    if (fd0 == null || fd0 < from) return false
  }
  if (flt.b) {
    const to = dayStart(new Date(flt.b + 'T00:00'))
    if (fd0 == null || fd0 > to) return false
  }
  if (flt.p && !row.pri) return false
  return true
}
