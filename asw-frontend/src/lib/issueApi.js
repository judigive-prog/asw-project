import { apiFetch } from './api.js'

async function parseJsonOk(res) {
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`${res.status} — ${text.slice(0, 280)}`)
  }
  if (!text) return null
  return JSON.parse(text)
}

export async function fetchIssue(apiKey, issueId) {
  const res = await apiFetch(`/api/issues/${issueId}/`, apiKey)
  return parseJsonOk(res)
}

export async function addIssueTag(apiKey, issueId, body) {
  const res = await apiFetch(`/api/issues/${issueId}/tags/`, apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function removeIssueTag(apiKey, issueId, tagId) {
  const res = await apiFetch(`/api/issues/${issueId}/tags/${tagId}/`, apiKey, {
    method: 'DELETE',
  })
  if (!res.ok && res.status !== 204) {
    const text = await res.text()
    throw new Error(`${res.status} — ${text.slice(0, 280)}`)
  }
}

export async function patchIssue(apiKey, issueId, body) {
  const res = await apiFetch(`/api/issues/${issueId}/`, apiKey, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseJsonOk(res)
}

export async function deleteIssue(apiKey, issueId) {
  const res = await apiFetch(`/api/issues/${issueId}/`, apiKey, { method: 'DELETE' })
  if (!res.ok && res.status !== 204) {
    const text = await res.text()
    throw new Error(`${res.status} — ${text.slice(0, 280)}`)
  }
}

export async function assignIssue(apiKey, issueId, assignedToId) {
  const res = await apiFetch(`/api/issues/${issueId}/assign/`, apiKey, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assigned_to_id: assignedToId }),
  })
  return parseJsonOk(res)
}

export async function assignIssueToMe(apiKey, issueId) {
  const res = await apiFetch(`/api/issues/${issueId}/assign-to-me/`, apiKey, { method: 'PUT' })
  return parseJsonOk(res)
}

export async function changeIssueStatus(apiKey, issueId, statusId) {
  const res = await apiFetch(`/api/issues/${issueId}/change-status/`, apiKey, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status_id: statusId }),
  })
  return parseJsonOk(res)
}

export async function fetchIssueComments(apiKey, issueId) {
  const res = await apiFetch(`/api/issues/${issueId}/comments/`, apiKey)
  return parseJsonOk(res)
}

export async function createIssueComment(apiKey, issueId, content) {
  const res = await apiFetch(`/api/issues/${issueId}/comments/`, apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
  return parseJsonOk(res)
}

export async function updateIssueComment(apiKey, issueId, commentId, content) {
  const res = await apiFetch(`/api/issues/${issueId}/comments/${commentId}/`, apiKey, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
  return parseJsonOk(res)
}

export async function deleteIssueComment(apiKey, issueId, commentId) {
  const res = await apiFetch(`/api/issues/${issueId}/comments/${commentId}/`, apiKey, {
    method: 'DELETE',
  })
  if (!res.ok && res.status !== 204) {
    const text = await res.text()
    throw new Error(`${res.status} — ${text.slice(0, 280)}`)
  }
}

export async function watchIssue(apiKey, issueId) {
  const res = await apiFetch(`/api/issues/${issueId}/watchers/`, apiKey, { method: 'POST' })
  return parseJsonOk(res)
}

export async function addIssueWatchers(apiKey, issueId, userIds) {
  const res = await apiFetch(`/api/issues/${issueId}/watchers/multiple/`, apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_ids: userIds }),
  })
  return parseJsonOk(res)
}

export async function unwatchIssue(apiKey, issueId, userId) {
  const res = await apiFetch(`/api/issues/${issueId}/watchers/${userId}/`, apiKey, {
    method: 'DELETE',
  })
  if (!res.ok && res.status !== 204) {
    const text = await res.text()
    throw new Error(`${res.status} — ${text.slice(0, 280)}`)
  }
}

export async function setIssueDeadline(apiKey, issueId, dueDate, dueDateReason) {
  const res = await apiFetch(`/api/issues/${issueId}/deadlines/`, apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ due_date: dueDate, due_date_reason: dueDateReason || '' }),
  })
  return parseJsonOk(res)
}

export async function clearIssueDeadline(apiKey, issueId) {
  const res = await apiFetch(`/api/issues/${issueId}/deadlines/`, apiKey, { method: 'DELETE' })
  if (!res.ok && res.status !== 204) {
    const text = await res.text()
    throw new Error(`${res.status} — ${text.slice(0, 280)}`)
  }
}

export async function uploadIssueAttachment(apiKey, issueId, file) {
  const fd = new FormData()
  fd.append('file', file)
  const res = await apiFetch(`/api/issues/${issueId}/attachments/`, apiKey, {
    method: 'POST',
    body: fd,
  })
  return parseJsonOk(res)
}

export async function deleteIssueAttachment(apiKey, issueId, attachmentId) {
  const res = await apiFetch(`/api/issues/${issueId}/attachments/${attachmentId}/`, apiKey, {
    method: 'DELETE',
  })
  if (!res.ok && res.status !== 204) {
    const text = await res.text()
    throw new Error(`${res.status} — ${text.slice(0, 280)}`)
  }
}

export async function fetchIssueActivities(apiKey, issueId) {
  const res = await apiFetch(`/api/issues/${issueId}/activities/`, apiKey)
  return parseJsonOk(res)
}

export async function fetchCatalog(apiKey, path) {
  const res = await apiFetch(path, apiKey)
  return parseJsonOk(res)
}

export function parseBulkSubjectsText(raw) {
  return String(raw || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/** Converteix resposta 400 del bulk en mapa { índex0: missatge }. */
export function parseBulkInsertErrors(data, subjectCount) {
  const byIndex = {}

  if (Array.isArray(data)) {
    data.forEach((item, idx) => {
      if (idx >= subjectCount || !item || typeof item !== 'object') return
      const msgs = []
      for (const val of Object.values(item)) {
        if (Array.isArray(val)) msgs.push(...val.map(String))
        else if (val != null) msgs.push(String(val))
      }
      if (msgs.length) byIndex[idx] = msgs.join(' ')
    })
    return byIndex
  }

  if (data && typeof data === 'object' && data.errors && typeof data.errors === 'object') {
    for (const [idx, msg] of Object.entries(data.errors)) {
      const i = Number(idx)
      if (Number.isFinite(i) && i >= 0 && i < subjectCount) {
        byIndex[i] = String(msg)
      }
    }
  }

  return byIndex
}

export async function bulkCreateIssues(apiKey, subjects) {
  const payload = subjects.map((subject) => ({ subject }))
  const res = await apiFetch('/api/issues/bulk/', apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  if (!res.ok) {
    const err = new Error(
      (data && typeof data === 'object' && data.detail) || `${res.status} bulk insert failed`,
    )
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}
