import { getApiBaseUrl } from '../config/users.js'

export function apiUrl(pathWithQuery) {
  const base = getApiBaseUrl().replace(/\/$/, '')
  const path = pathWithQuery.startsWith('/') ? pathWithQuery : `/${pathWithQuery}`
  return base ? `${base}${path}` : path
}

export async function apiFetch(pathWithQuery, apiKey, init = {}) {
  const url = apiUrl(pathWithQuery)
  const key = String(apiKey || '').trim()
  const headers = {
    Accept: 'application/json',
    ...init.headers,
    'X-Api-Key': key,
  }
  return fetch(url, { ...init, headers })
}
