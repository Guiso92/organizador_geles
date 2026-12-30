import {
  actualizar,
  armarGeles,
  completar,
  gelEnCurso,
  gelVacio,
  mover,
  type Acomodo,
  type Destino,
  type GelArmado,
  type GelManual,
} from '@/lib/acomodo-geles'
import { filterOk } from '@/lib/samples/filters'
import { armarAuto, type FilasPrograma } from '@/lib/samples/pack'
import type { PackGel, PackProgram, ParsedRow, WorkFilters } from '@/lib/types'

export type AcomodoProgramas = Record<string, Acomodo>
export type Firma = Record<string, [string, string, 0 | 1][]>
export type Contexto = FilasPrograma & { filtros: WorkFilters }
export type Resultado = { acomodo: Acomodo; error?: string }

const VACIO: Acomodo = { geles: [] }

export const idEnCurso = (prog: string) => `en-curso-${prog.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

export const claveLugar = (gid: string, pos: number, lado: number) => `${gid}|${pos}|${lado}`

export const acomodoDe = (todos: AcomodoProgramas, prog: string) => todos[prog] ?? VACIO

const ubicadasEn = (acomodo: Acomodo, filas: ParsedRow[]) => {
  const pendientes = new Set(armarGeles(acomodo, filas).pending)
  return new Set(filas.filter((f) => !pendientes.has(f)))
}

const tieneMuestras = (gel: GelManual) => gel.lugares.some(Boolean)

const mismosLugares = (a: GelManual, b: GelManual) => a.lugares.every((uid, i) => uid === b.lugares[i])

export function mismoAcomodo(a: Acomodo, b: Acomodo) {
  return (
    a.geles.length === b.geles.length &&
    a.geles.every(
      (g, i) => g.id === b.geles[i].id && !!g.aceptado === !!b.geles[i].aceptado && mismosLugares(g, b.geles[i]),
    )
  )
}

export function separarPorFiltro(acomodo: Acomodo, filas: ParsedRow[], filtros: WorkFilters) {
  const fijas = ubicadasEn(acomodo, filas)
  const visibles: ParsedRow[] = []
  const fuera: ParsedRow[] = []
  for (const f of filas) (fijas.has(f) || filterOk(filtros, f) ? visibles : fuera).push(f)
  return { visibles, fuera }
}

function revisarAceptados(antes: Acomodo, despues: Acomodo, cambioPatron: (uid: string) => boolean = () => false): Acomodo {
  const previos = new Map(antes.geles.map((g) => [g.id, g]))
  return {
    geles: despues.geles.map((g) => {
      if (!g.aceptado) return g
      const previo = previos.get(g.id)
      const igual = !!previo && mismosLugares(previo, g) && !g.lugares.some((uid) => uid && cambioPatron(uid))
      return igual ? g : { ...g, aceptado: false }
    }),
  }
}

export function firmar(programas: FilasPrograma[], filtros: WorkFilters): Firma {
  return Object.fromEntries(
    programas.map(({ prog, filas }) => [
      prog,
      filas.map((f): [string, string, 0 | 1] => [f.uid, f.pk, filterOk(filtros, f) ? 1 : 0]),
    ]),
  )
}

export function mismaFirma(a: Firma, b: Firma) {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function sincronizar(
  todos: AcomodoProgramas,
  programas: FilasPrograma[],
  filtros: WorkFilters,
  anterior: Firma,
  nuevoId: () => string,
): AcomodoProgramas {
  const patronPrevio = new Map(Object.values(anterior).flatMap((filas) => filas.map(([uid, pk]) => [uid, pk])))
  return Object.fromEntries(
    programas.map(({ prog, filas }) => {
      const antes = acomodoDe(todos, prog)
      const patron = new Map(filas.map((f) => [f.uid, f.pk]))
      const { visibles } = separarPorFiltro(antes, filas, filtros)
      const despues = actualizar(antes, visibles, armarAuto, nuevoId)
      const cambioPatron = (uid: string) => patronPrevio.has(uid) && patronPrevio.get(uid) !== patron.get(uid)
      return [prog, revisarAceptados(antes, despues, cambioPatron)]
    }),
  )
}

export function quitarGel(
  todos: AcomodoProgramas,
  programas: FilasPrograma[],
  prog: string,
  gid: string,
  nuevoId: () => string,
): AcomodoProgramas {
  const filas = programas.find((p) => p.prog === prog)?.filas ?? []
  const resto: Acomodo = { geles: acomodoDe(todos, prog).geles.filter((g) => g.id !== gid) }
  const next = { ...todos, [prog]: actualizar(resto, [...ubicadasEn(resto, filas)], () => [], nuevoId) }
  return Object.fromEntries(Object.entries(next).filter(([p]) => programas.some((x) => x.prog === p)))
}

export function calcularEnCurso(acomodo: Acomodo, visibles: ParsedRow[], prog: string): GelManual | null {
  const gel = gelEnCurso(armarGeles(acomodo, visibles).pending, idEnCurso(prog))
  return gel && tieneMuestras(gel) ? gel : null
}

function enCursoDe(acomodo: Acomodo, { prog, filas, filtros }: Contexto) {
  const { visibles } = separarPorFiltro(acomodo, filas, filtros)
  return { visibles, gel: calcularEnCurso(acomodo, visibles, prog) }
}

function fijarCompletos(acomodo: Acomodo, ctx: Contexto, nuevoId: () => string): Acomodo {
  let actual = acomodo
  for (;;) {
    const { visibles, gel } = enCursoDe(actual, ctx)
    if (!gel || !armarGeles({ geles: [gel] }, visibles).gels[0].complete) return actual
    actual = { geles: [...actual.geles, { ...gel, id: nuevoId() }] }
  }
}

export function moverAMano(
  acomodo: Acomodo,
  ctx: Contexto,
  uid: string,
  destino: Destino | null,
  nuevoId: () => string,
): Resultado {
  const { visibles, gel } = enCursoDe(acomodo, ctx)
  const usaEnCurso = !!gel && (gel.lugares.includes(uid) || destino?.gelId === gel.id)
  const fijado = usaEnCurso ? { ...gel, id: nuevoId() } : null
  const base: Acomodo = fijado ? { geles: [...acomodo.geles, fijado] } : acomodo
  const meta = fijado && destino?.gelId === gel!.id ? { ...destino, gelId: fijado.id } : destino
  const { acomodo: movido, error } = mover(base, visibles, uid, meta)
  if (error) return { acomodo, error }
  if (mismoAcomodo(base, movido)) return { acomodo }
  const sinVacio: Acomodo = { geles: movido.geles.filter((g) => g.id !== fijado?.id || tieneMuestras(g)) }
  return { acomodo: fijarCompletos(revisarAceptados(base, sinVacio), ctx, nuevoId) }
}

export function destinosPermitidos(acomodo: Acomodo, ctx: Contexto, uid: string): Set<string> {
  const { visibles, gel } = enCursoDe(acomodo, ctx)
  const fila = visibles.find((f) => f.uid === uid)
  const base: Acomodo = { geles: gel ? [...acomodo.geles, gel] : acomodo.geles }
  const permitidos = new Set<string>()
  if (!fila) return permitidos
  for (const g of base.geles) {
    for (let pos = 1; pos <= 9; pos++) {
      for (const lado of fila.half ? ([0, 1] as const) : ([0] as const)) {
        const { acomodo: movido, error } = mover(base, visibles, uid, { gelId: g.id, pos, lado })
        if (!error && movido !== base) permitidos.add(claveLugar(g.id, pos, lado))
      }
    }
  }
  return permitidos
}

export function agregarGel(acomodo: Acomodo, nuevoId: () => string): Acomodo {
  return { geles: [...acomodo.geles, gelVacio(nuevoId())] }
}

export function completarHuecos(acomodo: Acomodo, ctx: Contexto, nuevoId: () => string): Resultado {
  const { visibles } = separarPorFiltro(acomodo, ctx.filas, ctx.filtros)
  const lleno = completar(acomodo, visibles)
  if (mismoAcomodo(acomodo, lleno)) return { acomodo, error: 'No hay pendientes compatibles para los huecos.' }
  return { acomodo: fijarCompletos(revisarAceptados(acomodo, lleno), ctx, nuevoId) }
}

export function reacomodar(ctx: Contexto, nuevoId: () => string): Acomodo {
  const { visibles } = separarPorFiltro(VACIO, ctx.filas, ctx.filtros)
  return actualizar(VACIO, visibles, armarAuto, nuevoId)
}

export function aceptarIncompleto(acomodo: Acomodo, ctx: Contexto, gid: string, nuevoId: () => string): Acomodo {
  const { gel } = enCursoDe(acomodo, ctx)
  if (gel?.id === gid) return { geles: [...acomodo.geles, { ...gel, id: nuevoId(), aceptado: true }] }
  return { geles: acomodo.geles.map((g) => (g.id === gid ? { ...g, aceptado: true } : g)) }
}

export function armarProgramas(
  todos: AcomodoProgramas,
  programas: FilasPrograma[],
  filtros: WorkFilters,
  soloCompletos: boolean,
): { programs: PackProgram[]; filteredOut: ParsedRow[] } {
  const filteredOut: ParsedRow[] = []
  let numero = 0

  const programs = programas.map(({ prog, filas }): PackProgram => {
    const acomodo = acomodoDe(todos, prog)
    const { visibles, fuera } = separarPorFiltro(acomodo, filas, filtros)
    filteredOut.push(...fuera)

    const presentar = (g: GelArmado<ParsedRow>, enCurso: boolean): PackGel => {
      const vacio = !g.cols.some((c) => c.s.some(Boolean))
      return {
        gid: g.id!,
        numero: enCurso && soloCompletos ? null : ++numero,
        cols: g.cols,
        complete: g.complete,
        faltan: g.faltan ?? [],
        callesVacias: g.callesVacias ?? 0,
        enCurso,
        excl: vacio || (soloCompletos && !g.complete),
      }
    }

    const fijos = armarGeles(acomodo, visibles)
    const curso = calcularEnCurso(acomodo, visibles, prog)
    const armadoCurso = curso ? armarGeles({ geles: [curso] }, fijos.pending) : null
    return {
      prog,
      n: visibles.length,
      filas,
      gels: [
        ...fijos.gels.map((g) => presentar(g, false)),
        ...(armadoCurso?.gels.map((g) => presentar(g, true)) ?? []),
      ],
      pending: armadoCurso ? armadoCurso.pending : fijos.pending,
    }
  })

  return { programs, filteredOut }
}
