import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../lib/api.js'
import { fetchCatalog } from '../lib/issueApi.js'
import IssueDueDateIcon from './IssueDueDateIcon.jsx'
import './WatchedIssuesTab.css'

const DEFAULT_ORDERING = '-created_at'

const SORT_OPTIONS = [
  { label: 'Modified', orderKey: 'modified' },
  { label: 'Type', orderKey: 'type' },
  { label: 'Severity', orderKey: 'severity' },
  { label: 'Issue', orderKey: 'id' },
  { label: 'Status', orderKey: 'status' },
]

function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function IssueRow({ issue }) {
  return (
    <div className="watched-issue-row">
      <div className="watched-issue-left">
        <div className="watched-issue-dots">
          {issue.type ? (
            <span className="dot" style={{ backgroundColor: issue.type.color }} title={issue.type.name} />
          ) : (
            <span className="dot color-bg-gray" title="No Type" />
          )}
          {issue.severity ? (
            <span className="dot" style={{ backgroundColor: issue.severity.color }} title={issue.severity.name} />
          ) : (
            <span className="dot color-bg-gray" title="No Severity" />
          )}
        </div>
        <div className="watched-issue-id">#{issue.id}</div>
      </div>
      <div className="watched-issue-subject">
        <Link to={`/issues/${issue.id}`}>{issue.subject}</Link>
        <IssueDueDateIcon dueDate={issue.due_date} dueDateConfig={issue.due_date_config} />
      </div>
      <div className="watched-issue-status">
        <span className="status-pill">{issue.status?.name ?? 'No Status'}</span>
      </div>
      <div className="watched-issue-date">{formatDate(issue.created_at)}</div>
    </div>
  )
}

export default function WatchedIssuesTab({ userId, apiKey, isOwnProfile }) {
  const [issues, setIssues] = useState(null)
  const [statuses, setStatuses] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [ordering, setOrdering] = useState(DEFAULT_ORDERING)

  // Build query with filters for watched issues
  const buildQuery = () => {
    const q = new URLSearchParams()
    // This filter will get issues where the user is a watcher
    q.set('watchers_in', String(userId))
    q.set('ordering', ordering)
    return q.toString()
  }

  const queryString = useMemo(() => buildQuery(), [userId, ordering])

  // Fetch issues
  useEffect(() => {
    if (!apiKey) return
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await apiFetch(`/api/issues/?${queryString}`, apiKey)
        const text = await res.text()
        if (!res.ok) {
          throw new Error(`${res.status} — ${text.slice(0, 200)}`)
        }
        const data = JSON.parse(text)
        if (!cancelled) {
          setIssues(Array.isArray(data) ? data : [])
        }
      } catch (e) {
        if (!cancelled) {
          setIssues(null)
          setError(String(e.message || e))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [apiKey, queryString])

  // Fetch catalog data (only statuses needed)
  useEffect(() => {
    if (!apiKey) return
    let cancelled = false

    ;(async () => {
      try {
        const statusesData = await fetchCatalog(apiKey, '/api/statuses/')
        if (!cancelled) {
          setStatuses(Array.isArray(statusesData) ? statusesData : [])
        }
      } catch {
        if (!cancelled) {
          setStatuses([])
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [apiKey])

  return (
    <div className="watched-issues-panel">
      {loading && <p className="watched-issues-status">Loading…</p>}
      {error && (
        <p className="watched-issues-error" role="alert">
          {error}
        </p>
      )}
      {!loading && !error && issues && issues.length === 0 && (
        <p className="watched-issues-status">No watched issues.</p>
      )}
      {!loading && !error && issues && issues.length > 0 && (
        <div className="watched-issues-container">
          <div className="watched-issues-sort-chips" role="toolbar" aria-label="Sort list">
            {SORT_OPTIONS.map(({ label, orderKey }) => (
              <button
                key={orderKey}
                type="button"
                className={`watched-issues-sort-chip${
                  ordering === orderKey || ordering === `-${orderKey}` ? ' watched-issues-sort-chip-active' : ''
                }`}
                onClick={() => {
                  if (ordering === orderKey) {
                    setOrdering(`-${orderKey}`)
                  } else if (ordering === `-${orderKey}`) {
                    setOrdering(DEFAULT_ORDERING)
                  } else {
                    setOrdering(orderKey)
                  }
                }}
                aria-pressed={ordering === orderKey || ordering === `-${orderKey}`}
              >
                {label}
                {ordering === orderKey && ' ↑'}
                {ordering === `-${orderKey}` && ' ↓'}
              </button>
            ))}
          </div>

          <div className="watched-issues-list">
            {issues.map((issue) => (
              <IssueRow key={issue.id} issue={issue} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
