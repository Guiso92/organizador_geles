import type { WorkSample } from '@/lib/types'

export function nuevoUid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

export function conUid(samples: WorkSample[]): WorkSample[] {
  if (samples.every((sample) => sample.uid)) return samples
  return samples.map((sample) => (sample.uid ? sample : { ...sample, uid: nuevoUid() }))
}
