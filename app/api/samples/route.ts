import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import type { SessionState, WorkSample } from '@/lib/types'

type Store = Map<string, SessionState>
const globalStore = globalThis as typeof globalThis & { __ifeSessionStore?: Store }
const sessions = globalStore.__ifeSessionStore ?? (globalStore.__ifeSessionStore = new Map())
const COOKIE = 'ife-work-session'

function sessionFor(request: NextRequest) {
  const existing = request.cookies.get(COOKIE)?.value
  return existing && /^[\da-f-]{36}$/i.test(existing) ? existing : randomUUID()
}

function responseWithSession(body: SessionState | { error: string }, sessionId: string, status = 200) {
  const response = NextResponse.json(body, { status })
  response.cookies.set(COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  })
  return response
}

function isSample(item: unknown): item is WorkSample {
  if (!item || typeof item !== 'object') return false
  const row = item as Partial<WorkSample>
  return (
    typeof row.id === 'string' &&
    row.id.length > 0 &&
    row.id.length <= 20 &&
    typeof row.sample === 'string' &&
    row.sample.length <= 40 &&
    Array.isArray(row.codes) &&
    row.codes.every((c) => typeof c === 'string' && c.length <= 20) &&
    typeof row.date === 'string' &&
    row.date.length <= 40 &&
    typeof row.priority === 'boolean' &&
    typeof row.repetition === 'boolean' &&
    typeof row.discarded === 'boolean' &&
    (row.antOverride === null ||
      row.antOverride === undefined ||
      (Array.isArray(row.antOverride) &&
        row.antOverride.every((a) => typeof a === 'string' && a.length <= 12))) &&
    (row.scanIndex === null ||
      row.scanIndex === undefined ||
      (typeof row.scanIndex === 'number' && Number.isFinite(row.scanIndex)))
  )
}

export async function GET(request: NextRequest) {
  const id = sessionFor(request)
  const state = sessions.get(id) ?? { samples: [] }
  sessions.set(id, state)
  return responseWithSession(state, id)
}

export async function PUT(request: NextRequest) {
  const id = request.cookies.get(COOKIE)?.value
  if (!id || !sessions.has(id)) {
    return NextResponse.json({ error: 'La sesión expiró. Recargá la aplicación.' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'El cuerpo debe ser JSON válido.' }, { status: 400 })
  }

  if (!body || typeof body !== 'object' || !Array.isArray((body as { samples?: unknown }).samples)) {
    return NextResponse.json({ error: 'Se esperaba una lista de muestras.' }, { status: 400 })
  }

  const samples = (body as { samples: unknown[] }).samples
  if (samples.length > 2000) {
    return NextResponse.json({ error: 'La corrida supera el máximo de 2000 muestras.' }, { status: 413 })
  }

  if (!samples.every(isSample)) {
    return NextResponse.json({ error: 'Una o más muestras tienen datos inválidos.' }, { status: 422 })
  }

  const state: SessionState = {
    samples: samples.map((item) => {
      const row = item as WorkSample
      return {
        id: row.id,
        sample: row.sample,
        codes: row.codes,
        date: row.date,
        priority: row.priority,
        repetition: row.repetition,
        discarded: row.discarded,
        antOverride: row.antOverride ?? null,
        scanIndex: row.scanIndex ?? null,
      }
    }),
  }
  sessions.set(id, state)
  return NextResponse.json(state)
}
