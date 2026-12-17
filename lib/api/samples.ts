import type { SessionState, WorkSample } from '@/lib/types'

export async function fetchSession(url: string): Promise<SessionState> {
  const response = await fetch(url)
  if (!response.ok) throw new Error('No se pudo cargar la sesión')
  return response.json()
}

export async function putSamples(samples: WorkSample[]): Promise<SessionState> {
  const response = await fetch('/api/samples', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ samples }),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error ?? 'No se pudo guardar')
  return result as SessionState
}
