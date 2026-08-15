import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../lib/api.js'
import { fetchCatalog } from '../lib/issueApi.js'
import IssueDueDateIcon from './IssueDueDateIcon.jsx'
import './OpenAssignedIssuesTab.css'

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
    <div className="assigned-issue-row">
      <div className="assigned-issue-left">
        <div className="assigned-issue-dots">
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
        <div className="assigned-issue-id">#{issue.id}</div>
      </div>
      <div className="assigned-issue-subject">
        <Link to={`/issues/${issue.id}`}>{issue.subject}</Link>
        <IssueDueDateIcon dueDate={issue.due_date} dueDateConfig={issue.due_date_config} />
      </div>
      <div className="assigned-issue-status">
        <span className="status-pill">{issue.status?.name ?? 'No Status'}</span>
      </div>
      <div className="assigned-issue-date">{formatDate(issue.created_at)}</div>
    </div>
  )
}

export default function OpenAssignedIssuesTab({ userId, apiKey, isOwnProfile }) {
  const [issues, setIssues] = useState(null)
  const [statuses, setStatuses] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [ordering, setOrdering] = useState(DEFAULT_ORDERING)

  // Build query with filters
  const buildQuery = () => {
    const q = new URLSearchParams()
    q.set('assigned_to_in', String(userId))
    // Get open statuses (not closed)
    const openStatuses = statuses
      .filter((s) => !s.is_closed)
      .map((s) => s.name)
      .join(',')
    if (openStatuses) {
      q.set('status_name_in', openStatuses)
    }
    q.set('ordering', ordering)
    return q.toString()
  }

  const queryString = useMemo(() => buildQuery(), [userId, statuses, ordering])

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

  // Fetch catalog data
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
    <div className="open-assigned-issues-panel">
      {loading && <p className="assigned-issues-status">Loading…</p>}
      {error && (
        <p className="assigned-issues-error" role="alert">
          {error}
        </p>
      )}
      {!loading && !error && issues && issues.length === 0 && (
        <p className="assigned-issues-status">No open assigned issues.</p>
      )}
      {!loading && !error && issues && issues.length > 0 && (
        <div className="assigned-issues-container">
          <div className="assigned-issues-sort-chips" role="toolbar" aria-label="Sort list">
            {SORT_OPTIONS.map(({ label, orderKey }) => (
              <button
                key={orderKey}
                type="button"
                className={`assigned-issues-sort-chip${
                  ordering === orderKey || ordering === `-${orderKey}` ? ' assigned-issues-sort-chip-active' : ''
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

          <div className="assigned-issues-list">
            {issues.map((issue) => (
              <IssueRow key={issue.id} issue={issue} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
