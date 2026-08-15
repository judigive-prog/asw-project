import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useUser } from '../context/UserContext.jsx'
import { apiFetch } from '../lib/api.js'
import { fetchCatalog } from '../lib/issueApi.js'
import AnimatedList from '../components/AnimatedList.jsx'
import IssueAssignControl from '../components/IssueAssignControl.jsx'
import IssueDueDateIcon from '../components/IssueDueDateIcon.jsx'
import IssueFilters from '../components/IssueFilters.jsx'
import TaigaMark from '../components/TaigaMark.jsx'
import BulkInsertModal from '../components/BulkInsertModal.jsx'
import './IssuesPage.css'

const DEFAULT_ORDERING = '-modified'

const MOBILE_SORT_KEYS = [
  { label: 'Modified', orderKey: 'modified' },
  { label: 'Issue', orderKey: 'subject' },
  { label: 'Status', orderKey: 'status' },
  { label: 'Type', orderKey: 'type' },
  { label: 'Severity', orderKey: 'severity' },
  { label: 'Priority', orderKey: 'priority' },
  { label: 'Assigned', orderKey: 'assigned_to' },
]

function buildIssuesQuery(searchParams) {
  const q = new URLSearchParams()
  const search = (searchParams.get('q') || '').trim()
  if (search) q.set('q', search)
  q.set('ordering', searchParams.get('ordering') || DEFAULT_ORDERING)

  // Add filter parameters
  const typeFilter = (searchParams.get('type_name_in') || '').trim()
  if (typeFilter) q.set('type_name_in', typeFilter)

  const severityFilter = (searchParams.get('severity_name_in') || '').trim()
  if (severityFilter) q.set('severity_name_in', severityFilter)

  const priorityFilter = (searchParams.get('priority_name_in') || '').trim()
  if (priorityFilter) q.set('priority_name_in', priorityFilter)

  const statusFilter = (searchParams.get('status_name_in') || '').trim()
  if (statusFilter) q.set('status_name_in', statusFilter)

  const assignedToFilter = (searchParams.get('assigned_to_in') || '').trim()
  if (assignedToFilter) q.set('assigned_to_in', assignedToFilter)

  const tagsFilter = (searchParams.get('tags_in') || '').trim()
  if (tagsFilter) q.set('tags_in', tagsFilter)

  const createdByFilter = (searchParams.get('created_by_in') || '').trim()
  if (createdByFilter) q.set('created_by_in', createdByFilter)

  return q.toString()
}

function SortHeader({ label, orderKey, currentOrdering, onSetOrdering, variant = 'column' }) {
  const isAsc = currentOrdering === orderKey
  const isDesc = currentOrdering === `-${orderKey}`
  let arrow = ''
  if (isAsc) arrow = ' ↑'
  if (isDesc) arrow = ' ↓'

  function cycle() {
    if (isAsc) onSetOrdering(`-${orderKey}`)
    else if (isDesc) onSetOrdering(orderKey)
    else onSetOrdering(orderKey)
  }

  const isChip = variant === 'chip'
  const isActive = isAsc || isDesc

  if (isChip) {
    return (
      <button
        type="button"
        className={`issues-sort-chip${isActive ? ' issues-sort-chip-active' : ''}`}
        onClick={cycle}
        aria-pressed={isActive}
      >
        {label}
        {arrow}
      </button>
    )
  }

  const isDotCol = orderKey === 'type' || orderKey === 'severity' || orderKey === 'priority'
  const isAssignCol = orderKey === 'assigned_to'

  let sortCellClass = 'issues-sort-cell'
  if (isDotCol) sortCellClass += ' issues-sort-cell--dot'
  if (isAssignCol) sortCellClass += ' issues-sort-cell--assign'

  return (
    <div className={sortCellClass} role="columnheader">
      <button type="button" className="issues-sort-btn" onClick={cycle}>
        <span className="issues-sort-btn-label">
          {label}
          {arrow}
        </span>
      </button>
    </div>
  )
}

function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function IssueDots({ issue }) {
  return (
    <>
      {issue.type ? (
        <span className="dot" style={{ backgroundColor: issue.type.color }} title={issue.type.name} />
      ) : (
        <span className="dot color-bg-gray" title="No Type" />
      )}
      {issue.severity ? (
        <span
          className="dot"
          style={{ backgroundColor: issue.severity.color }}
          title={issue.severity.name}
        />
      ) : (
        <span className="dot color-bg-gray" title="No Severity" />
      )}
      {issue.priority ? (
        <span
          className="dot"
          style={{ backgroundColor: issue.priority.color }}
          title={issue.priority.name}
        />
      ) : (
        <span className="dot color-bg-gray" title="No Priority" />
      )}
    </>
  )
}

function IssueCard({ issue, users, apiKey, onAssigned, onAssignError }) {
  return (
    <div className="issues-grid-row issue-data-row">
      <span className="issues-cell issues-cell--dot" aria-hidden>
        {issue.type ? (
          <span className="dot" style={{ backgroundColor: issue.type.color }} title={issue.type.name} />
        ) : (
          <span className="dot color-bg-gray" title="No Type" />
        )}
      </span>
      <span className="issues-cell issues-cell--dot" aria-hidden>
        {issue.severity ? (
          <span
            className="dot"
            style={{ backgroundColor: issue.severity.color }}
            title={issue.severity.name}
          />
        ) : (
          <span className="dot color-bg-gray" title="No Severity" />
        )}
      </span>
      <span className="issues-cell issues-cell--dot" aria-hidden>
        {issue.priority ? (
          <span
            className="dot"
            style={{ backgroundColor: issue.priority.color }}
            title={issue.priority.name}
          />
        ) : (
          <span className="dot color-bg-gray" title="No Priority" />
        )}
      </span>
      <div className="issue-data-row-dots-mobile" aria-hidden>
        <IssueDots issue={issue} />
      </div>
      <div className="issues-cell issues-cell--issue">
        <div className="issue-card-title-row">
          <span className="issue-ref">#{issue.id}</span>
          <Link
            className="issue-subject issue-main"
            to={`/issues/${issue.id}`}
            onClick={(e) => e.stopPropagation()}
          >
            {issue.subject}
          </Link>
          <IssueDueDateIcon dueDate={issue.due_date} dueDateConfig={issue.due_date_config} />
        </div>
        {issue.tags?.length > 0 && (
          <div className="issue-tags-list">
            {issue.tags.map((tag) => (
              <span key={tag.id} className="issue-tag-chip" style={{ backgroundColor: tag.color }}>
                {tag.name}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="issue-data-row-foot">
        <div className="issue-data-row-foot-meta">
          <span className="issues-cell issues-cell--status">
            <span className="status-pill">{issue.status?.name ?? 'No Status'}</span>
          </span>
          <span className="issues-cell issues-cell--date issue-date">
            {formatDate(issue.modified ?? issue.created_at)}
          </span>
        </div>
        <div className="issues-cell issues-cell--assign">
          <IssueAssignControl
            issue={issue}
            users={users}
            apiKey={apiKey}
            onAssigned={onAssigned}
            onError={onAssignError}
          />
        </div>
      </div>
    </div>
  )
}

export default function IssuesPage() {
  const navigate = useNavigate()
  const { activeUser } = useUser()
  const [searchParams, setSearchParams] = useSearchParams()
  const [issues, setIssues] = useState(null)
  const [users, setUsers] = useState([])
  const [types, setTypes] = useState([])
  const [severities, setSeverities] = useState([])
  const [priorities, setPriorities] = useState([])
  const [statuses, setStatuses] = useState([])
  const [tags, setTags] = useState([])
  const [error, setError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showBulkInsert, setShowBulkInsert] = useState(false)
  const [listRefreshKey, setListRefreshKey] = useState(0)

  const queryString = useMemo(() => buildIssuesQuery(searchParams), [searchParams])
  const ordering = searchParams.get('ordering') || DEFAULT_ORDERING
  const qValue = searchParams.get('q') || ''

  // Parse filters from URL
  const currentFilters = useMemo(() => {
    return {
      types: (searchParams.get('type_name_in') || '').split(',').filter(Boolean),
      severities: (searchParams.get('severity_name_in') || '').split(',').filter(Boolean),
      priorities: (searchParams.get('priority_name_in') || '').split(',').filter(Boolean),
      statuses: (searchParams.get('status_name_in') || '').split(',').filter(Boolean),
      assignedTo: (searchParams.get('assigned_to_in') || '')
        .split(',')
        .filter(Boolean)
        .map(Number),
      tags: (searchParams.get('tags_in') || '')
        .split(',')
        .filter(Boolean)
        .map(Number),
      createdBy: (searchParams.get('created_by_in') || '')
        .split(',')
        .filter(Boolean)
        .map(Number),
    }
  }, [searchParams])

  function setOrdering(next) {
    const nextParams = new URLSearchParams(searchParams)
    if (next === DEFAULT_ORDERING || !next) nextParams.delete('ordering')
    else nextParams.set('ordering', next)
    setSearchParams(nextParams, { replace: true })
  }

  function handleFilterChange(filters) {
    const nextParams = new URLSearchParams(searchParams)

    // Update filter parameters
    if (filters.types?.length > 0) {
      nextParams.set('type_name_in', filters.types.join(','))
    } else {
      nextParams.delete('type_name_in')
    }

    if (filters.severities?.length > 0) {
      nextParams.set('severity_name_in', filters.severities.join(','))
    } else {
      nextParams.delete('severity_name_in')
    }

    if (filters.priorities?.length > 0) {
      nextParams.set('priority_name_in', filters.priorities.join(','))
    } else {
      nextParams.delete('priority_name_in')
    }

    if (filters.statuses?.length > 0) {
      nextParams.set('status_name_in', filters.statuses.join(','))
    } else {
      nextParams.delete('status_name_in')
    }

    if (filters.assignedTo?.length > 0) {
      nextParams.set('assigned_to_in', filters.assignedTo.join(','))
    } else {
      nextParams.delete('assigned_to_in')
    }

    if (filters.tags?.length > 0) {
      nextParams.set('tags_in', filters.tags.join(','))
    } else {
      nextParams.delete('tags_in')
    }

    if (filters.createdBy?.length > 0) {
      nextParams.set('created_by_in', filters.createdBy.join(','))
    } else {
      nextParams.delete('created_by_in')
    }

    setSearchParams(nextParams, { replace: true })
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!activeUser?.apiKey) return
      setLoading(true)
      setError(null)
      try {
        const res = await apiFetch(`/api/issues/?${queryString}`, activeUser.apiKey)
        const text = await res.text()
        if (!res.ok) {
          throw new Error(`${res.status} — ${text.slice(0, 200)}`)
        }
        const data = JSON.parse(text)
        if (!cancelled) setIssues(Array.isArray(data) ? data : [])
      } catch (e) {
        if (!cancelled) {
          setIssues(null)
          setError(String(e.message || e))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [activeUser?.apiKey, queryString, listRefreshKey])

  useEffect(() => {
    if (!activeUser?.apiKey) return
    let cancelled = false
    ;(async () => {
      try {
        const data = await fetchCatalog(activeUser.apiKey, '/api/users/')
        if (!cancelled) setUsers(Array.isArray(data) ? data : [])
      } catch {
        if (!cancelled) setUsers([])
      }
    })()
    return () => {
      cancelled = true
    }
  }, [activeUser?.apiKey])

  useEffect(() => {
    if (!activeUser?.apiKey) return
    let cancelled = false
    ;(async () => {
      try {
        const [typesData, severitiesData, prioritiesData, statusesData, tagsData] = await Promise.all([
          fetchCatalog(activeUser.apiKey, '/api/types/'),
          fetchCatalog(activeUser.apiKey, '/api/severities/'),
          fetchCatalog(activeUser.apiKey, '/api/priorities/'),
          fetchCatalog(activeUser.apiKey, '/api/statuses/'),
          fetchCatalog(activeUser.apiKey, '/api/tags/'),
        ])
        if (!cancelled) {
          setTypes(Array.isArray(typesData) ? typesData : [])
          setSeverities(Array.isArray(severitiesData) ? severitiesData : [])
          setPriorities(Array.isArray(prioritiesData) ? prioritiesData : [])
          setStatuses(Array.isArray(statusesData) ? statusesData : [])
          setTags(Array.isArray(tagsData) ? tagsData : [])
        }
      } catch {
        if (!cancelled) {
          setTypes([])
          setSeverities([])
          setPriorities([])
          setStatuses([])
          setTags([])
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [activeUser?.apiKey])

  function handleIssueAssigned(issueId, assignedUser) {
    setActionError(null)
    setIssues((prev) =>
      prev?.map((item) =>
        item.id === issueId ? { ...item, assigned_to: assignedUser } : item,
      ) ?? prev,
    )
  }

  function onSearchSubmit(e) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const q = (fd.get('q') || '').toString().trim()
    const next = new URLSearchParams(searchParams)
    if (q) next.set('q', q)
    else next.delete('q')
    setSearchParams(next, { replace: true })
  }

  function clearSearch() {
    const next = new URLSearchParams(searchParams)
    next.delete('q')
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="issues-page">
      <div className="page-header">
        <h1>Issues</h1>
      </div>

      <div className="issues-toolbar">
        <form className="toolbar-search-form" onSubmit={onSearchSubmit}>
          <div className="toolbar-search-combo">
            <Link
              to="/issues"
              className="toolbar-search-brand"
              aria-label="AWS Project Delivery 3 — Issues"
            >
              <TaigaMark size="xs" />
            </Link>
            <input
              className="toolbar-search"
              type="search"
              name="q"
              placeholder="subject or reference"
              defaultValue={qValue}
              key={qValue}
              aria-label="Search issues"
            />
            <button type="submit" className="btn-search" aria-label="Search">
              ⌕
            </button>
          </div>
          {qValue ? (
            <button type="button" className="btn-clear-search" onClick={clearSearch}>
              Clear
            </button>
          ) : null}
        </form>

        <div className="issues-toolbar-right">
          <IssueFilters
            types={types}
            severities={severities}
            priorities={priorities}
            statuses={statuses}
            users={users}
            tags={tags}
            selectedFilters={currentFilters}
            onFilterChange={handleFilterChange}
          />
          <button
            type="button"
            className="btn-bulk-insert"
            onClick={() => setShowBulkInsert(true)}
          >
            <span className="btn-bulk-icon" aria-hidden="true">
              +
            </span>
            <span>Bulk insert</span>
          </button>
          <span className="btn-new-issue btn-new-issue-disabled" title="Coming soon">
            + NEW ISSUE
          </span>
        </div>
      </div>

      <BulkInsertModal
        open={showBulkInsert}
        onClose={() => setShowBulkInsert(false)}
        apiKey={activeUser?.apiKey}
        onSuccess={() => setListRefreshKey((k) => k + 1)}
      />

      <main className="issues-page-main">
        {actionError && (
          <p className="issues-error" role="alert">
            {actionError}
          </p>
        )}
        {loading && <p className="issues-status">Loading…</p>}
        {error && (
          <p className="issues-error" role="alert">
            {error}
          </p>
        )}
        {!loading && !error && issues && issues.length === 0 && (
          <p className="issues-status">No issues.</p>
        )}
        {!loading && !error && issues && issues.length > 0 && (
          <div className="issues-container">
            <div className="issues-sort-chips" role="toolbar" aria-label="Sort list">
              {MOBILE_SORT_KEYS.map(({ label, orderKey }) => (
                <SortHeader
                  key={orderKey}
                  label={label}
                  orderKey={orderKey}
                  currentOrdering={ordering}
                  onSetOrdering={setOrdering}
                  variant="chip"
                />
              ))}
            </div>
            <div className="issues-table">
              <div className="issues-grid-frame">
                <div className="issues-grid-row issues-sort-head" role="row">
                  <SortHeader label="Type" orderKey="type" currentOrdering={ordering} onSetOrdering={setOrdering} />
                  <SortHeader label="Severity" orderKey="severity" currentOrdering={ordering} onSetOrdering={setOrdering} />
                  <SortHeader label="Priority" orderKey="priority" currentOrdering={ordering} onSetOrdering={setOrdering} />
                  <SortHeader label="Issue" orderKey="subject" currentOrdering={ordering} onSetOrdering={setOrdering} />
                  <SortHeader label="Status" orderKey="status" currentOrdering={ordering} onSetOrdering={setOrdering} />
                  <SortHeader label="Modified" orderKey="modified" currentOrdering={ordering} onSetOrdering={setOrdering} />
                  <SortHeader label="Assign to" orderKey="assigned_to" currentOrdering={ordering} onSetOrdering={setOrdering} />
                </div>
                <AnimatedList
                  items={issues}
                  getItemKey={(issue) => issue.id}
                  renderItem={(issue) => (
                    <IssueCard
                      issue={issue}
                      users={users}
                      apiKey={activeUser.apiKey}
                      onAssigned={handleIssueAssigned}
                      onAssignError={setActionError}
                    />
                  )}
                  onItemSelect={(issue) => navigate(`/issues/${issue.id}`)}
                  showGradients
                  enableArrowNavigation
                  displayScrollbar
                  className="issues-animated-list"
                  maxHeight="min(70vh, 620px)"
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
