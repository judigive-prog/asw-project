import { apiFetch } from './api.js'

async function parseJsonOk(res) {
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`${res.status} — ${text.slice(0, 280)}`)
  }
  if (!text) return null
  return JSON.parse(text)
}

//Obtiene el id del usuario a partir del username
export async function fetchApiUserId(apiKey, username) {
  const res = await apiFetch('/api/users/', apiKey)
  const data = await parseJsonOk(res)
  if (!Array.isArray(data)) return null
  const row = data.find((u) => u.username === username)
  return row?.id ?? null
}

//Obtiene el perfil del usuario a partir del id
export async function fetchUserProfile(apiKey, userId) {
  const res = await apiFetch(`/api/users/${userId}/`, apiKey)
  return parseJsonOk(res)
}

//Actualiza el perfil del usuario a partir del id
export async function patchUserProfile(apiKey, userId, { bio, avatarFile }) {
  const fd = new FormData()
  if (bio !== undefined) fd.append('bio', bio ?? '')
  if (avatarFile) fd.append('avatar', avatarFile)
  const res = await apiFetch(`/api/users/${userId}/`, apiKey, {
    method: 'PATCH',
    body: fd,
  })
  return parseJsonOk(res)
}
