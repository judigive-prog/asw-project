/** URL absoluta del backend (només producció / preview sense proxy). */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://asw-projecte-c1zk.onrender.com'

/**
 * Base per a fetch: en `npm run dev` cadena buida → mateix origen i proxy Vite (`/api` → Render).
 * Així s’evita CORS. En build estàtic sense proxy, s’usa API_BASE_URL.
 */
export function getApiBaseUrl() {
  if (import.meta.env.DEV) return ''
  return import.meta.env.VITE_API_BASE_URL || API_BASE_URL
}

export const DEMO_USERS = [
  {
    id: 'pau',
    label: 'Pau Pedrejón',
    username: 'pau8',
    apiKey:
      '11279b2ee5a10ffaa9e37d9c30e690cb84b8b8150707819c1e3f8cbe0750a6f5',
  },
  {
    id: 'paula',
    label: 'Paula Torreblanca',
    username: 'paula',
    apiKey:
      'c01b9cda7f887aa7dede67bd14c9dc02aed2eb1f57a99240876bd05063f18fc6',
  },
  {
    id: 'judit',
    label: 'Judit Giner',
    username: 'judit',
    apiKey:
      'edf64b2f87ebce3d0a2bdc5b1e954856fe249169a72e36eaaa0c9e74a66db800',
  },
  {
    id: 'jordi',
    label: 'Jordi Navarrete',
    username: 'jordi',
    apiKey:
      'ab72c6f47115e540f8ad9aa97ea4cc0e410936e1c7556575590c485b2e4ea7bc',
  },
]
