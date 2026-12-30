// Acomodo de los geles de un programa (Suero, u Orina + LCR). Funciones puras, sin React.
// Un gel tiene 18 lugares: índice = (posición - 1) * 2 + lado (0 izquierda, 1 derecha).
// Una muestra de 4 a 6 calles usa el lado 0 y ocupa la posición entera.
export type Fila = { uid: string; pk: string; pat: string[]; half: boolean }
export type GelManual = { id: string; lugares: (string | null)[]; aceptado?: boolean }
export type Acomodo = { geles: GelManual[] }
export type Destino = { gelId: string; pos: number; lado: 0 | 1 }

type Columna<F> = { t: string | null; pat: string[]; half: boolean; s: (F | null)[] }
export type GelArmado<F> = { id?: string; cols: Columna<F>[]; complete: boolean; faltan?: string[]; callesVacias?: number }

const indice = (pos: number, lado: number) => (pos - 1) * 2 + lado
const columnaDe = (i: number) => Math.floor(i / 2) % 3
const lugaresDeColumna = (c: number) => [0, 1, 2].flatMap((f) => [indice(f * 3 + c + 1, 0), indice(f * 3 + c + 1, 1)])
const nombre = (pat: string[]) => (pat.length === 6 ? "completa" : pat.map((x) => (x === "K" ? "κ" : x === "L" ? "λ" : x)).join(" "))
const copiar = (a: Acomodo): Acomodo => ({ geles: a.geles.map((g) => ({ ...g, lugares: [...g.lugares] })) })

export const gelVacio = (id: string): GelManual => ({ id, lugares: Array(18).fill(null) })

/** Convierte geles armados por el algoritmo actual en geles fijos. */
export function desdeAutomatico<F extends Fila>(gels: GelArmado<F>[], nuevoId: () => string): Acomodo {
  return {
    geles: gels.map((g) => {
      const gel = gelVacio(nuevoId())
      g.cols.forEach((col, c) =>
        col.s.forEach((f, k) => {
          if (!f) return
          const fila = col.half ? Math.floor(k / 2) : k
          gel.lugares[indice(fila * 3 + c + 1, col.half ? k % 2 : 0)] = f.uid
        }),
      )
      return gel
    }),
  }
}

/** Mueve UNA muestra. destino null = pasarla a pendientes. Si el lugar está ocupado, se intercambian. */
export function mover<F extends Fila>(a: Acomodo, filas: F[], uid: string, destino: Destino | null): { acomodo: Acomodo; error?: string } {
  const por = new Map(filas.map((f) => [f.uid, f]))
  const f = por.get(uid)
  if (!f) return { acomodo: a, error: "Esa muestra ya no está en la lista." }
  const n = copiar(a)
  let origen: { gel: GelManual; i: number } | null = null
  for (const gel of n.geles) {
    const i = gel.lugares.indexOf(uid)
    if (i >= 0) origen = { gel, i }
  }
  if (!destino) {
    if (origen) origen.gel.lugares[origen.i] = null
    return { acomodo: n }
  }
  const gel = n.geles.find((g) => g.id === destino.gelId)
  if (!gel) return { acomodo: a, error: "Ese gel ya no existe." }
  const i = indice(destino.pos, f.half ? destino.lado : 0)
  const ocupante = gel.lugares[i]
  if (ocupante === uid) return { acomodo: a }
  if (origen) origen.gel.lugares[origen.i] = null
  const otra = lugaresDeColumna(columnaDe(i)).map((x) => gel.lugares[x]).map((u) => (u ? por.get(u) : undefined)).find((x) => x && x.pk !== f.pk)
  if (otra)
    return { acomodo: a, error: `La columna ${columnaDe(i) + 1} es ${nombre(otra.pat)} y esta muestra es ${nombre(f.pat)}. Elegí otra columna o vaciá esa.` }
  gel.lugares[i] = uid
  if (ocupante && origen) origen.gel.lugares[origen.i] = ocupante
  return { acomodo: n }
}

/** Llena los huecos con pendientes compatibles, en el orden recibido, sin mover lo ya ubicado. */
export function completar<F extends Fila>(a: Acomodo, filas: F[]): Acomodo {
  const n = copiar(a)
  const por = new Map(filas.map((f) => [f.uid, f]))
  const puestas = new Set(n.geles.flatMap((g) => g.lugares))
  let libres = filas.filter((f) => !puestas.has(f.uid))
  for (const vacias of [false, true])
    for (const gel of n.geles)
      for (let c = 0; c < 3; c++) {
        const ls = lugaresDeColumna(c)
        const primera = ls.map((i) => gel.lugares[i]).find(Boolean)
        if (!primera !== vacias) continue
        const guia = primera ? por.get(primera) : libres[0]
        if (!guia) continue
        for (const i of ls) {
          if (gel.lugares[i] || (!guia.half && i % 2)) continue
          const f = libres.find((x) => x.pk === guia.pk)
          if (!f) break
          gel.lugares[i] = f.uid
          libres = libres.filter((x) => x !== f)
        }
      }
  return n
}

/** Gel en curso: con lo pendiente, el gel al que le faltan menos muestras para cerrarse. No es fijo. */
export function gelEnCurso<F extends Fila>(pendientes: F[], id: string): GelManual | null {
  if (!pendientes.length) return null
  const grupos = [...new Set(pendientes.map((f) => f.pk))].map((pk) => {
    const s = pendientes.filter((f) => f.pk === pk)
    return { s, cap: s[0].half ? 6 : 3 }
  })
  let mejor: { n: number[]; faltan: number; entran: number } | null = null
  const probar = (k: number, n: number[], cols: number, faltan: number, entran: number) => {
    if (k === grupos.length) {
      const total = faltan + (3 - cols) * 3
      if (!mejor || total < mejor.faltan || (total === mejor.faltan && entran > mejor.entran)) mejor = { n: [...n], faltan: total, entran }
      return
    }
    const { s, cap } = grupos[k]
    for (let c = 0; c <= Math.min(3 - cols, Math.ceil(s.length / cap)); c++) {
      n[k] = c
      probar(k + 1, n, cols + c, faltan + Math.max(0, c * cap - s.length), entran + Math.min(c * cap, s.length))
    }
    n[k] = 0
  }
  probar(0, grupos.map(() => 0), 0, 0, 0)
  const gel = gelVacio(id)
  let col = 0
  grupos.forEach((g, k) => {
    for (let c = 0; c < mejor!.n[k]; c++, col++) {
      const ls = lugaresDeColumna(col).filter((i) => g.cap === 6 || i % 2 === 0)
      g.s.slice(c * g.cap, (c + 1) * g.cap).forEach((f, j) => (gel.lugares[ls[j]] = f.uid))
    }
  })
  return gel
}

/**
 * Se llama cada vez que cambia la lista (escaneo, alta, eliminación, edición, carga del PDF).
 * 1) saca lo que ya no existe; 2) llena huecos; 3) cierra los geles nuevos que se completan.
 * Nunca mueve una muestra ya ubicada. armarAuto es el algoritmo actual, con "solo geles completos".
 */
export function actualizar<F extends Fila>(a: Acomodo, filas: F[], armarAuto: (pendientes: F[]) => GelArmado<F>[], nuevoId: () => string): Acomodo {
  const validas = new Set(armarGeles(a, filas).gels.flatMap((g) => g.cols.flatMap((c) => c.s.map((f) => f?.uid))))
  const limpio: Acomodo = {
    geles: a.geles.map((g) => ({ ...g, lugares: g.lugares.map((u) => (u && validas.has(u) ? u : null)) })).filter((g) => g.lugares.some(Boolean)),
  }
  const lleno = completar(limpio, filas)
  const nuevos = armarAuto(armarGeles(lleno, filas).pending).filter((g) => g.complete)
  return { geles: [...lleno.geles, ...desdeAutomatico(nuevos, nuevoId).geles] }
}

/** Devuelve la misma forma que el armado actual, para que pantalla, gradilla y hojas lo usen igual. */
export function armarGeles<F extends Fila>(a: Acomodo, filas: F[]): { gels: GelArmado<F>[]; pending: F[] } {
  const por = new Map(filas.map((f) => [f.uid, f]))
  const puestas = new Set<string>()
  const gels = a.geles.map((g) => {
    const faltan: string[] = []
    let callesVacias = 0
    const cols = [0, 1, 2].map((c): Columna<F> => {
      const s = lugaresDeColumna(c).map((i) => (g.lugares[i] ? (por.get(g.lugares[i]!) ?? null) : null))
      // Si se editaron los códigos de una muestra ubicada, manda el patrón de la mayoría.
      const votos = new Map<string, number>()
      s.forEach((f) => f && votos.set(f.pk, (votos.get(f.pk) ?? 0) + 1))
      const t = [...votos].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null
      const guia = s.find((f) => f && f.pk === t)
      if (!guia) {
        faltan.push(`Columna ${c + 1} vacía: entran 3 completas o 6 de 3 calles`)
        callesVacias += 18
        return { t: null, pat: [], half: false, s: [] }
      }
      const ok = s.map((f) => (f && f.pk === t ? f : null))
      const lista = guia.half ? ok : ok.filter((_, k) => k % 2 === 0)
      lista.forEach((f) => f && puestas.add(f.uid))
      const huecos = lista.filter((f) => !f).length
      if (huecos) {
        faltan.push(`Columna ${c + 1}: ${huecos === 1 ? "falta 1 muestra" : `faltan ${huecos} muestras`} ${nombre(guia.pat)}`)
        callesVacias += huecos * (guia.half ? 3 : 6)
      }
      return { t, pat: guia.pat, half: guia.half, s: lista }
    })
    return { id: g.id, cols, complete: !faltan.length || !!g.aceptado, faltan, callesVacias }
  })
  return { gels, pending: filas.filter((f) => !puestas.has(f.uid)) }
}
