import { API_BASE_URL } from '../config/users.js'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

function isLocalHost(hostname) {
  return LOCAL_HOSTS.has(hostname)
}

/** Origen del backend local (Django runserver). */
function localBackendOrigin() {
  if (typeof window !== 'undefined') {
    const { hostname, port } = window.location
    if (isLocalHost(hostname) && (port === '8000' || port === '')) {
      return window.location.origin
    }
  }
  const fromEnv = import.meta.env.VITE_API_BASE_URL
  if (fromEnv && /^https?:\/\//i.test(fromEnv)) {
    try {
      const { origin } = new URL(fromEnv)
      return origin
    } catch {
      /* ignore */
    }
  }
  return 'http://127.0.0.1:8000'
}

/**
 * URL vàlida per a <img src>.
 * - Manté URLs absolutes a :8000 (p. ex. http://localhost:8000/media/...).
 * - Corrigeix només URLs locals sense port (http://localhost/media/... → path o :8000).
 * - En dev Vite, /media/... passa pel proxy.
 */
export function resolveMediaUrl(url) {
  if (url == null || typeof url !== 'string') return null
  const u = url.trim()
  if (!u) return null

  if (/^https?:\/\//i.test(u)) {
    try {
      const parsed = new URL(u)
      const path = `${parsed.pathname}${parsed.search}`

      if (isLocalHost(parsed.hostname)) {
        // Backend local amb port explícit: no tocar (cas que ja funcionava).
        if (parsed.port === '8000') {
          return u
        }
        // http://localhost/media/... sense port → path (Vite proxy) o :8000.
        if (!parsed.port && path.startsWith('/media/')) {
          if (import.meta.env.DEV) {
            return path
          }
          return `${localBackendOrigin()}${path}`
        }
      }

      return u
    } catch {
      return u
    }
  }

  const path = u.startsWith('/') ? u : `/${u}`

  if (import.meta.env.DEV) {
    return path
  }

  if (typeof window !== 'undefined' && isLocalHost(window.location.hostname)) {
    return `${window.location.origin}${path}`
  }

  const base = (import.meta.env.VITE_API_BASE_URL || API_BASE_URL || '').replace(/\/$/, '')
  return base ? `${base}${path}` : path
}
