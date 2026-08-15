import { apiFetch } from './api.js'

async function parseJsonOk(res) {
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`${res.status} — ${text.slice(0, 280)}`)
  }
  if (!text) return null
  return JSON.parse(text)
}

async function parseDeleteOk(res) {
  if (!res.ok && res.status !== 204) {
    const text = await res.text()
    throw new Error(`${res.status} — ${text.slice(0, 280)}`)
  }
}

export async function fetchPriorities(apiKey) {
  const res = await apiFetch('/api/priorities/', apiKey)
  return parseJsonOk(res)
}

export async function createPriority(apiKey, body) {
  const res = await apiFetch('/api/priorities/', apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function updatePriority(apiKey, id, body) {
  const res = await apiFetch(`/api/priorities/${id}/`, apiKey, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function deletePriority(apiKey, id) {
  const res = await apiFetch(`/api/priorities/${id}/`, apiKey, { method: 'DELETE' })
  await parseDeleteOk(res)
}

export async function fetchSeverities(apiKey) {
  const res = await apiFetch('/api/severities/', apiKey)
  return parseJsonOk(res)
}

export async function createSeverity(apiKey, body) {
  const res = await apiFetch('/api/severities/', apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function updateSeverity(apiKey, id, body) {
  const res = await apiFetch(`/api/severities/${id}/`, apiKey, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function deleteSeverity(apiKey, id) {
  const res = await apiFetch(`/api/severities/${id}/`, apiKey, { method: 'DELETE' })
  await parseDeleteOk(res)
}

export async function fetchTags(apiKey) {
  const res = await apiFetch('/api/tags/', apiKey)
  return parseJsonOk(res)
}

export async function createTag(apiKey, body) {
  const res = await apiFetch('/api/tags/', apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function updateTag(apiKey, id, body) {
  const res = await apiFetch(`/api/tags/${id}/`, apiKey, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function deleteTag(apiKey, id) {
  const res = await apiFetch(`/api/tags/${id}/`, apiKey, { method: 'DELETE' })
  await parseDeleteOk(res)
}

export async function fetchTypes(apiKey) {
  const res = await apiFetch('/api/types/', apiKey)
  return parseJsonOk(res)
}

export async function createType(apiKey, body) {
  const res = await apiFetch('/api/types/', apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function updateType(apiKey, id, body) {
  const res = await apiFetch(`/api/types/${id}/`, apiKey, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function deleteType(apiKey, id) {
  const res = await apiFetch(`/api/types/${id}/`, apiKey, { method: 'DELETE' })
  await parseDeleteOk(res)
}

export async function fetchDueDates(apiKey) {
  const res = await apiFetch('/api/due-dates/', apiKey)
  return parseJsonOk(res)
}

export async function createDueDate(apiKey, body) {
  const res = await apiFetch('/api/due-dates/', apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function updateDueDate(apiKey, id, body) {
  const res = await apiFetch(`/api/due-dates/${id}/`, apiKey, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function deleteDueDate(apiKey, id) {
  const res = await apiFetch(`/api/due-dates/${id}/`, apiKey, { method: 'DELETE' })
  await parseDeleteOk(res)
}

export async function fetchStatuses(apiKey) {
  const res = await apiFetch('/api/statuses/', apiKey)
  return parseJsonOk(res)
}

export async function createStatus(apiKey, body) {
  const res = await apiFetch('/api/statuses/', apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function updateStatus(apiKey, id, body) {
  const res = await apiFetch(`/api/statuses/${id}/`, apiKey, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function deleteStatus(apiKey, id) {
  const res = await apiFetch(`/api/statuses/${id}/`, apiKey, { method: 'DELETE' })
  await parseDeleteOk(res)
}
