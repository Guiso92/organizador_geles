import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const modules = [
  'lib/acomodo-geles',
  'lib/samples/acomodo-programas',
  'lib/samples/pack',
  'lib/samples/parse-rows',
  'lib/samples/serialize',
  'lib/samples/build-locations',
  'lib/print/sheets',
  'lib/config/defaults',
  'lib/samples/uid',
  'lib/samples/identifiers',
  'lib/samples/extract-lis-pdf',
]
const { outputFiles } = await build({
  stdin: {
    contents: modules.map((m) => `export * from './${m}'`).join('\n'),
    resolveDir: new URL('..', import.meta.url).pathname,
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
})
const app = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const ORINA = 'Orina + LCR'

class Banco {
  constructor(cfg = {}) {
    this.cfg = { ...app.DEFAULT_CONFIG, order: 'escaneo', ...cfg }
    this.muestras = []
    this.acomodos = {}
    this.firma = {}
    this.filtros = {}
    this.ids = 0
    this.serie = 10000000
    this.nuevoId = () => `g${++this.ids}`
  }
  get programas() {
    return app.ordenarFilas(this.cfg, app.parseSamples(this.cfg, this.muestras).rows)
  }
  get vista() {
    return app.armarProgramas(this.acomodos, this.programas, this.filtros, this.cfg.full)
  }
  get salida() {
    return app.buildLocations(this.vista.programs)
  }
  programa(prog = ORINA) {
    return this.vista.programs.find((p) => p.prog === prog)
  }
  fijos(prog = ORINA) {
    return this.programa(prog).gels.filter((g) => !g.enCurso)
  }
  curso(prog = ORINA) {
    return this.programa(prog).gels.find((g) => g.enCurso)
  }
  acomodo(prog = ORINA) {
    return app.acomodoDe(this.acomodos, prog)
  }
  ctx(prog = ORINA) {
    return { prog, filas: this.programas.find((p) => p.prog === prog)?.filas ?? [], filtros: this.filtros }
  }
  cambiar(muestras) {
    this.muestras = muestras
    this.sincronizar()
  }
  sincronizar() {
    this.acomodos = app.sincronizar(this.acomodos, this.programas, this.filtros, this.firma, this.nuevoId)
    this.firma = app.firmar(this.programas, this.filtros)
  }
  escanear(codigo, n = 1, extra = {}) {
    const uids = []
    for (let i = 0; i < n; i++) {
      const muestra = app.createEmptySample({ id: String(++this.serie), sample: 'Orina', codes: [codigo], ...extra })
      uids.push(muestra.uid)
      this.cambiar([...this.muestras, muestra])
    }
    return uids
  }
  eliminar(uid) {
    this.cambiar(this.muestras.filter((m) => m.uid !== uid))
  }
  mover(uid, destino, prog = ORINA) {
    const r = app.moverAMano(this.acomodo(prog), this.ctx(prog), uid, destino, this.nuevoId)
    this.acomodos = { ...this.acomodos, [prog]: r.acomodo }
    return r.error
  }
  lugar(uid) {
    return this.salida.locations.find((l) => l.r.uid === uid)
  }
}

const cantidad = (gel) => gel.cols.flatMap((c) => c.s).filter(Boolean).length
const quince = () => {
  const b = new Banco()
  const completas = b.escanear('4882', 3)
  const medias = b.escanear('108', 12)
  return { b, completas, medias }
}

test('a) 3 completas y 9 ELP κ λ quedan en el gel en curso', () => {
  const b = new Banco()
  b.escanear('4882', 3)
  b.escanear('108', 9)
  assert.equal(b.fijos().length, 0)
  assert.equal(cantidad(b.curso()), 12)
  assert.deepEqual(b.curso().faltan, ['Columna 3: faltan 3 muestras ELP κ λ'])
  assert.equal(b.salida.locations.some((l) => l.rk), false)
})

test('b) con 3 más se cierra un gel de 15 sin calles vacías', () => {
  const { b } = quince()
  assert.equal(b.fijos().length, 1)
  assert.equal(cantidad(b.fijos()[0]), 15)
  assert.equal(b.salida.emptyLanes, 0)
  assert.equal(b.salida.gelCount, 1)
  assert.equal(b.curso(), undefined)
})

test('c) seguir escaneando no cambia el gel 1', () => {
  const { b } = quince()
  const antes = structuredClone(b.acomodo().geles[0])
  b.escanear('4882', 4)
  b.escanear('108', 13)
  assert.deepEqual(b.acomodo().geles[0], antes)
  assert.equal(b.fijos().length, 2)
})

test('d) y e) eliminar deja un hueco y la siguiente compatible lo ocupa', () => {
  const { b, medias } = quince()
  const antes = [...b.acomodo().geles[0].lugares]
  const i = antes.indexOf(medias[4])
  b.eliminar(medias[4])
  const con = b.acomodo().geles[0].lugares
  assert.deepEqual(con, antes.map((u, k) => (k === i ? null : u)))
  assert.match(b.fijos()[0].faltan.join(), /falta 1 muestra ELP κ λ/)
  assert.equal(b.fijos()[0].excl, true)
  b.escanear('4882')
  assert.equal(b.fijos()[0].complete, false)
  const [nueva] = b.escanear('108')
  assert.equal(b.acomodo().geles[0].lugares[i], nueva)
  assert.equal(b.fijos()[0].complete, true)
})

test('eliminar con una pendiente compatible la pone en ese lugar', () => {
  const { b, medias } = quince()
  const [extra] = b.escanear('108')
  const i = b.acomodo().geles[0].lugares.indexOf(medias[0])
  b.eliminar(medias[0])
  assert.equal(b.acomodo().geles[0].lugares[i], extra)
})

test('f) una completa no entra en una columna ELP κ λ', () => {
  const { b, completas } = quince()
  const antes = b.acomodo()
  const gelId = antes.geles[0].id
  const col = b.fijos()[0].cols.findIndex((c) => c.half)
  assert.match(b.mover(completas[0], { gelId, pos: col + 1, lado: 0 }), /es ELP κ λ y esta muestra es completa/)
  assert.equal(b.acomodo(), antes)
})

test('g) intercambiar dos ELP κ λ solo cambia esas dos', () => {
  const { b, medias } = quince()
  const previo = b.acomodo()
  const antes = [...previo.geles[0].lugares]
  const [x, y] = [antes.indexOf(medias[0]), antes.indexOf(medias[11])]
  assert.equal(b.mover(medias[0], { gelId: previo.geles[0].id, pos: Math.floor(y / 2) + 1, lado: y % 2 }), undefined)
  const esperado = [...antes]
  esperado[x] = medias[11]
  esperado[y] = medias[0]
  assert.deepEqual(b.acomodo().geles[0].lugares, esperado)
  assert.deepEqual(previo.geles[0].lugares, antes)
})

test('h) al recargar la firma coincide y no se recalcula', () => {
  const { b, medias } = quince()
  b.mover(medias[0], null)
  const guardado = JSON.parse(JSON.stringify({ a: b.acomodos, f: b.firma, m: b.muestras }))
  b.muestras = guardado.m
  assert.equal(app.mismaFirma(app.firmar(b.programas, b.filtros), guardado.f), true)
  assert.deepEqual(guardado.a, b.acomodos)
})

test('mover desde el gel en curso lo fija con la misma distribución', () => {
  const b = new Banco()
  const completas = b.escanear('4882', 3)
  const medias = b.escanear('108', 9)
  const antes = medias.map((u) => b.lugar(u)).map((l) => [l.pos, l.half])
  assert.equal(b.mover(completas[0], null), undefined)
  assert.equal(b.fijos().length, 1)
  assert.equal(cantidad(b.fijos()[0]), 11)
  assert.deepEqual(medias.map((u) => b.lugar(u)).map((l) => [l.pos, l.half]), antes)
})

test('los destinos permitidos coinciden con lo que acepta mover', () => {
  const { b, completas, medias } = quince()
  const deMedia = app.destinosPermitidos(b.acomodo(), b.ctx(), medias[0])
  const deCompleta = app.destinosPermitidos(b.acomodo(), b.ctx(), completas[0])
  assert.equal(deMedia.size, 11)
  assert.equal(deCompleta.size, 2)
})

test('suero y orina no se mezclan', () => {
  const { b } = quince()
  const [suero] = b.escanear('4885', 1, { sample: 'Suero' })
  assert.match(b.mover(suero, { gelId: b.acomodo().geles[0].id, pos: 1, lado: 0 }), /ya no está/)
})

test('el filtro no saca muestras de un gel fijo', () => {
  const { b } = quince()
  const antes = structuredClone(b.acomodos)
  b.escanear('108', 2)
  b.filtros = { p: true }
  b.sincronizar()
  assert.deepEqual(b.acomodos, antes)
  assert.equal(b.vista.filteredOut.length, 2)
})

test('cambiar el orden no mueve los geles fijos', () => {
  const { b } = quince()
  const antes = structuredClone(b.acomodos)
  b.cfg = { ...b.cfg, order: 'ingreso' }
  b.sincronizar()
  assert.deepEqual(b.acomodos, antes)
})

test('editar los códigos saca solo esa muestra', () => {
  const { b, medias } = quince()
  const antes = [...b.acomodo().geles[0].lugares]
  b.cambiar(b.muestras.map((m) => (m.uid === medias[2] ? { ...m, codes: ['4882'] } : m)))
  assert.deepEqual(b.acomodo().geles[0].lugares, antes.map((u) => (u === medias[2] ? null : u)))
})

test('un gel incompleto aceptado se imprime y vuelve a false si cambia', () => {
  const b = new Banco()
  b.escanear('4882', 3)
  b.escanear('108', 9)
  assert.equal(app.buildLoadSheetsHtml(b.cfg, b.salida.locations, null), '')
  const { gid } = b.curso()
  b.acomodos = { ...b.acomodos, [ORINA]: app.aceptarIncompleto(b.acomodo(), b.ctx(), gid, b.nuevoId) }
  assert.equal(b.fijos()[0].excl, false)
  assert.equal(b.salida.emptyLanes, 9)
  const hoja = app.buildLoadSheetsHtml(b.cfg, b.salida.locations, null)
  assert.match(hoja, /INCOMPLETO/)
  assert.match(hoja, /derecha vacía|vacía<\/div>/)
  b.escanear('108')
  assert.equal(b.acomodo().geles[0].aceptado, false)
  assert.equal(b.fijos()[0].excl, true)
})

test('correr un gel no cambia el contenido de los otros', () => {
  const { b } = quince()
  b.escanear('4882', 3)
  const segundas = b.escanear('108', 12)
  b.mover(segundas[0], null)
  const [primero, segundo] = structuredClone(b.acomodo().geles)
  const corridas = new Set(primero.lugares.filter(Boolean))
  b.muestras = b.muestras.filter((m) => !corridas.has(m.uid))
  b.acomodos = app.quitarGel(b.acomodos, b.programas, ORINA, primero.id, b.nuevoId)
  assert.deepEqual(b.acomodo().geles, [segundo])
  assert.equal(b.muestras.length, 15)
})

test('sin «solo geles completos» el gel en curso cuenta como uno más', () => {
  const b = new Banco({ full: false })
  b.escanear('4882', 2)
  assert.equal(b.curso().excl, false)
  assert.equal(b.curso().numero, 1)
  assert.equal(b.salida.gelCount, 1)
})

test('una muestra que solo ocupa la derecha conserva su lado', () => {
  const b = new Banco()
  const medias = b.escanear('108', 6)
  const izquierda = medias.find((u) => b.lugar(u).pos === 1 && b.lugar(u).half === 0)
  const derecha = medias.find((u) => b.lugar(u).pos === 1 && b.lugar(u).half === 1)
  b.mover(izquierda, null)
  assert.equal(b.lugar(derecha).half, 1)
  assert.equal(b.lugar(derecha).cl, '4–6')
  assert.equal(b.fijos()[0].cols.length, 3)
})

test('completar huecos y reacomodar todo', () => {
  const { b, medias } = quince()
  b.mover(medias[0], null)
  const lleno = app.completarHuecos(b.acomodo(), b.ctx(), b.nuevoId)
  assert.equal(lleno.error, undefined)
  assert.equal(lleno.acomodo.geles[0].lugares.filter(Boolean).length, 15)
  assert.ok(app.completarHuecos(lleno.acomodo, b.ctx(), b.nuevoId).error)
  assert.equal(app.reacomodar(b.ctx(), b.nuevoId).geles.length, 1)
})

test('la línea editada conserva códigos y uid', () => {
  assert.deepEqual(app.parseWorkline('12345678\tOrina\t4882+108\tPRIORIDAD').codes, ['4882', '108'])
  const previas = [1, 2, 3].map((n) => app.createEmptySample({ id: `1234567${n}`, sample: 'Orina', codes: ['108'] }))
  const texto = app.samplesToText(previas).split('\n')
  const editadas = app.textToSamples([texto[2], texto[0].replace('108', '4882')].join('\n'), previas)
  assert.deepEqual(editadas.map((m) => m.uid), [previas[2].uid, previas[0].uid])
})

test('las muestras guardadas sin uid reciben uno', () => {
  const [m] = app.conUid([{ id: '1' }])
  assert.match(m.uid, /^[0-9a-f-]{36}$/)
})

test('un ingreso con prefijo de número y letra es un paciente aparte', () => {
  const pacientes = app.parsePdfLines(app.DEFAULT_CONFIG, [
    'DW11000001 PEREZ JUAN 50 1660 OBRA SOCIAL',
    '4885 INMUNOFIJACION EN SUERO 2027-01-08 12:00',
    '04885 CADENA PESADA ALFA (IGA)',
    '4885A CADENA PESADA GAMMA (IGG)',
    '3F11000002 GOMEZ ANA 71 MEDICO UNO',
    '1131 CADENAS LIVIANAS KAPPA Y LAMBDA EN SUERO 2027-01-04 20:00',
    '9J11000003 RUIZ EVA 41 MEDICO DOS',
    '108 PROTEINAS DE BENCE JONES 2027-01-04 12:00',
  ])
  assert.deepEqual(
    pacientes.map((p) => [p.id, p.edad, p.pr.map((x) => x.c).join()]),
    [
      ['11000001', 50, '4885'],
      ['11000002', 71, '1131'],
      ['11000003', 41, '108'],
    ],
  )
})

test('el ingreso se limpia igual con cualquier prefijo o desde el tubo', () => {
  for (const valor of ['11331634', 'DW11331634', '3F11331634', '3f 11331634', '111331634662']) {
    assert.equal(app.cleanId(valor), '11331634')
  }
  assert.equal(app.cleanId('3F10652792-8'), '10652792-8')
})
