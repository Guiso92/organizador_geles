export function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = sessionStorage.getItem(key)
    return raw == null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function saveJson(key: string, value: unknown) {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
  }
}

export function loadString(key: string, fallback = ''): string {
  if (typeof window === 'undefined') return fallback
  try {
    return sessionStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

export function saveString(key: string, value: string) {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(key, value)
  } catch {
  }
}

export function removeKeys(keys: readonly string[]) {
  if (typeof window === 'undefined') return
  try {
    for (const key of keys) sessionStorage.removeItem(key)
  } catch {
  }
}
