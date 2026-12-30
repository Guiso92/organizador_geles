import type { AppConfig } from '@/lib/types'

export const DEFAULT_CONFIG: AppConfig = {
  order: 'listado',
  full: true,
  ant: 'ELP,G,A,M,K,L,D,E',
  prog: 'Suero=Suero; Orina=Orina + LCR; LCR=Orina + LCR',
  suf: 'Suero=662; Orina=037, 030',
  v: 8,
  p: [
    { c: '4885', n: 'INMUNOFIJACION EN SUERO', a: 'ELP,G,A,M,K,L', m: 'Suero' },
    { c: '1131', n: 'CADENAS LIVIANAS KAPPA Y LAMBDA EN SUERO', a: 'ELP,K,L', m: 'Suero' },
    { c: '1322', n: 'BANDAS OLIGOCLONALES (ELECTROFORESIS DE ZONA)', a: 'ELP,G,A,M,K,L', m: 'Suero, LCR' },
    { c: '4882', n: 'INMUNOFIJACION EN ORINA', a: 'ELP,G,A,M,K,L', m: 'Orina' },
    { c: '536', n: 'INMUNOELECTROFORESIS DE ORINA', a: 'ELP,K,L', m: 'Orina' },
    { c: '131', n: 'CADENAS LIVIANAS KAPPA Y LAMBDA EN ORINA', a: 'ELP,K,L', m: 'Orina' },
    { c: '108', n: 'PROTEINAS DE BENCE JONES', a: 'ELP,K,L', m: 'Orina' },
    { c: '7038', n: 'CADENAS KAPPA Y LAMBDA CUANT. ORINA', a: 'ELP,K,L', m: 'Orina' },
    { c: '923', n: 'PROTEINOGRAMA POR ELECTROFORESIS EN ORINA', a: 'ELP,K,L', m: 'Orina' },
    { c: '766', n: 'PROTEINOGRAMA EN LIQUIDOS BIOLOGICOS', a: 'ELP,K,L', m: 'LCR' },
    { c: '1535', n: 'INMUNOELECTROFORESIS EN LCR', a: 'ELP,K,L', m: 'LCR' },
    { c: '765', n: 'PROTEINOGRAMA POR ELECTROFORESIS EN LCR', a: 'ELP,K,L', m: 'LCR' },
  ],
}

export const FULL_LANES = ['ELP', 'G', 'A', 'M', 'K', 'L'] as const
export const HALF_LANES = ['ELP', 'K', 'L'] as const
export const ANTISERA_GLYPHS: Record<string, string> = { K: 'κ', L: 'λ' }

export const STORAGE_KEYS = {
  cfg: 'ife.cfg7',
  samples: 'ife.samples',
  hist: 'ife.hist',
  runs: 'ife.runs',
  flt: 'ife.flt',
  ord: 'ife.ord',
  scn: 'ife.scn',
  tab: 'ife.tab',
  pdf: 'ife.pdf9',
  acomodo: 'ife.acomodo',
  acomodoFirma: 'ife.acomodo.firma',
} as const

export const LEGACY_KEYS = [
  'ife.cfg',
  'ife.cfg2',
  'ife.cfg3',
  'ife.cfg4',
  'ife.cfg5',
  'ife.cfg6',
  'ife.inp',
  'ife.inp3',
  'ife.inp4',
  'ife.pdf',
  'ife.pdf7',
  'ife.inp7',
  'ife.pdf8',
] as const
