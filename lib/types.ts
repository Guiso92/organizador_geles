export type GelOrder = 'listado' | 'escaneo' | 'ingreso' | 'fecha'

export type PracticeCode = {
  c: string
  n: string
  a: string
  m: string
}

export type AppConfig = {
  order: GelOrder
  full: boolean
  ant: string
  prog: string
  suf: string
  p: PracticeCode[]
  v: number
}

export type WorkSample = {
  uid: string
  id: string
  sample: string
  codes: string[]
  date: string
  priority: boolean
  repetition: boolean
  discarded: boolean
  antOverride: string[] | null
  scanIndex: number | null
}

export type SessionState = {
  samples: WorkSample[]
}

export type TabId = 'pdf' | 'geles' | 'lista' | 'hist' | 'ayuda' | 'cfg'

export type PdfPractice = { c: string; n: string; f: string }

export type PdfPatient = {
  id: string
  raw: string
  edad: number | null
  pr: PdfPractice[]
  all: string[]
}

export type PdfCache = {
  name: string
  rows: PdfPatient[]
}

export type WorkFilters = {
  i?: string
  d?: string
  a?: string
  b?: string
  p?: boolean
}

export type HistEntry = {
  d: string
  gel: number
  prog: string
  pat: string
  pos: number
  rep: boolean
}

export type RunEntry = {
  d: string
  t: string
  gel: number
  prog: string
  n: number
  ids: string[]
}

export type PracticeRef = PracticeCode

export type ParsedRow = {
  uid: string
  i: number
  id: string
  m: string
  prog: string
  cs: string[]
  ps: PracticeRef[]
  fe: Date | null
  half: boolean
  pat: string[]
  pk: string
  ov: boolean
  pri: boolean
  rep: boolean
  disc: boolean
}

export type PackColumn = {
  t: string | null
  pat: string[]
  half: boolean
  s: (ParsedRow | null)[]
}

export type PackGel = {
  gid: string
  numero: number | null
  cols: PackColumn[]
  complete: boolean
  faltan: string[]
  callesVacias: number
  enCurso: boolean
  excl: boolean
}

export type PackProgram = {
  prog: string
  n: number
  filas: ParsedRow[]
  gels: PackGel[]
  pending: ParsedRow[]
}

export type LocationEntry = {
  r: ParsedRow
  prog: string
  gel: number | null
  gid: string
  pos: number | null
  c1: number
  c2: number
  cl: string
  ln: string[]
  half: number | null
  excl: boolean
  enCurso?: boolean
  incompleto?: boolean
  out?: boolean
  rk?: number
}
