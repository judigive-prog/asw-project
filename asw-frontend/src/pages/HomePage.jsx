import { useState } from 'react'
import { useUser } from '../context/UserContext.jsx'
import { apiFetch } from '../lib/api.js'

export default function HomePage() {
  const { activeUser } = useUser()
  const [healthStatus, setHealthStatus] = useState(null)
  const [healthLoading, setHealthLoading] = useState(false)
  const isDev = import.meta.env.DEV

  async function probeHealth() {
    if (!activeUser?.apiKey) return
    setHealthLoading(true)
    setHealthStatus(null)
    try {
      const res = await apiFetch('/api/health/', activeUser.apiKey)
      const text = await res.text()
      setHealthStatus({
        ok: res.ok,
        message: `${res.status} ${res.statusText} — ${text.slice(0, 120)}`,
      })
    } catch (e) {
      setHealthStatus({ ok: false, message: String(e.message || e) })
    } finally {
      setHealthLoading(false)
    }
  }

  return (
    <>
      <div className="page-header">
        <h1>Home</h1>
      </div>
      <main className="app-main-inner">
        <section className="surface-card">
          <h2 className="surface-card-title">Welcome, {activeUser?.label}</h2>
          <p className="surface-card-text">
            This is the React client for delivery 3. The issues list is under{' '}
            <strong>Issues</strong> (left sidebar).
          </p>
          {isDev && (
            <>
              <div className="surface-card-actions">
                <button
                  type="button"
                  className="btn-teal"
                  onClick={probeHealth}
                  disabled={healthLoading}
                >
                  {healthLoading ? 'Testing connection…' : 'Test API connection (health)'}
                </button>
              </div>
              {healthStatus && (
                <>
                  <p className={healthStatus.ok ? 'hint-ok' : 'hint-ko'}>{healthStatus.message}</p>
                  {!healthStatus.ok && healthStatus.message.includes('401') && (
                    <p className="hint-muted">
                      With a <strong>local</strong> profile key, you need a proxy to{' '}
                      <code>http://127.0.0.1:8000</code> and <code>runserver</code>. Restart{' '}
                      <code>npm run dev</code> after changing <code>.env.development</code>.
                    </p>
                  )}
                </>
              )}
            </>
          )}
        </section>
      </main>
    </>
  )
}
