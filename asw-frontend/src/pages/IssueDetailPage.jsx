import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import IssueMetaPicker from '../components/IssueMetaPicker.jsx'
import IssueAssignPanel from '../components/IssueAssignPanel.jsx'
import IssueWatchersPanel from '../components/IssueWatchersPanel.jsx'
import IssueDeadlineControl from '../components/IssueDeadlineControl.jsx'
import IssueTagsBar from '../components/IssueTagsBar.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import IssueActivityList from '../components/IssueActivityList.jsx'
import { useUser } from '../context/UserContext.jsx'
import { fetchDueDates, fetchPriorities, fetchSeverities, fetchTags, fetchTypes } from '../lib/catalogApi.js'
import { resolveMediaUrl } from '../lib/mediaUrl.js'
import {
  assignIssue,
  assignIssueToMe,
  changeIssueStatus,
  createIssueComment,
  deleteIssue,
  deleteIssueAttachment,
  deleteIssueComment,
  fetchCatalog,
  fetchIssue,
  fetchIssueComments,
  patchIssue,
  updateIssueComment,
  uploadIssueAttachment,
  unwatchIssue,
  watchIssue,
} from '../lib/issueApi.js'
import './ProfilePages.css'
import './IssueDetailPage.css'

function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function attachmentName(fileUrl) {
  if (!fileUrl) return 'Attachment'
  const parts = fileUrl.split('/')
  return decodeURIComponent(parts[parts.length - 1] || 'file')
}

export default function IssueDetailPage() {
  const { issueId } = useParams()
  const navigate = useNavigate()
  const { activeUser, apiUserId } = useUser()
  const id = Number(issueId)

  const [issue, setIssue] = useState(null)
  const [comments, setComments] = useState([])
  const [statuses, setStatuses] = useState([])
  const [priorities, setPriorities] = useState([])
  const [types, setTypes] = useState([])
  const [severities, setSeverities] = useState([])
  const [allTags, setAllTags] = useState([])
  const [dueDateConfigs, setDueDateConfigs] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [newComment, setNewComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [editingCommentId, setEditingCommentId] = useState(null)
  const [editCommentText, setEditCommentText] = useState('')
  const [showAssignPicker, setShowAssignPicker] = useState(false)
  const [showWatcherPicker, setShowWatcherPicker] = useState(false)

  const isCreator = issue && apiUserId != null && issue.created_by?.id === apiUserId
  const watchers = issue?.watchers ?? []
  const watcherIds = watchers.map((w) => w.id)
  const isWatching =
    apiUserId != null && watchers.some((w) => w.id === apiUserId)

  const loadIssue = useCallback(async () => {
    if (!activeUser?.apiKey || !Number.isFinite(id)) return
    const data = await fetchIssue(activeUser.apiKey, id)
    setIssue(data)
  }, [activeUser?.apiKey, id])

  const loadComments = useCallback(async () => {
    if (!activeUser?.apiKey || !Number.isFinite(id)) return
    const data = await fetchIssueComments(activeUser.apiKey, id)
    setComments(Array.isArray(data) ? data : [])
  }, [activeUser?.apiKey, id])

  const reloadAll = useCallback(async () => {
    await Promise.all([loadIssue(), loadComments()])
  }, [loadIssue, loadComments])

  useEffect(() => {
    if (!activeUser?.apiKey || !Number.isFinite(id)) {
      setLoading(false)
      setError(Number.isNaN(id) ? 'Invalid issue id.' : null)
      return
    }
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError(null)
      try {
        const [issueData, commentsData, statusData, prioritiesData, typesData, severitiesData, tagsData, dueDatesData, usersData] =
          await Promise.all([
            fetchIssue(activeUser.apiKey, id),
            fetchIssueComments(activeUser.apiKey, id),
            fetchCatalog(activeUser.apiKey, '/api/statuses/'),
            fetchPriorities(activeUser.apiKey),
            fetchTypes(activeUser.apiKey),
            fetchSeverities(activeUser.apiKey),
            fetchTags(activeUser.apiKey),
            fetchDueDates(activeUser.apiKey),
            fetchCatalog(activeUser.apiKey, '/api/users/'),
          ])
        if (cancelled) return
        setIssue(issueData)
        setComments(Array.isArray(commentsData) ? commentsData : [])
        setStatuses(Array.isArray(statusData) ? statusData : [])
        setPriorities(Array.isArray(prioritiesData) ? prioritiesData : [])
        setTypes(Array.isArray(typesData) ? typesData : [])
        setSeverities(Array.isArray(severitiesData) ? severitiesData : [])
        setAllTags(Array.isArray(tagsData) ? tagsData : [])
        setDueDateConfigs(Array.isArray(dueDatesData) ? dueDatesData : [])
        setUsers(Array.isArray(usersData) ? usersData : [])
      } catch (e) {
        if (!cancelled) {
          setIssue(null)
          setError(String(e.message || e))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [activeUser?.apiKey, id])

  async function runAction(fn) {
    setBusy(true)
    setError(null)
    try {
      await fn()
      await reloadAll()
    } catch (e) {
      setError(String(e.message || e))
    } finally {
      setBusy(false)
    }
  }

  async function onAddComment(e) {
    e.preventDefault()
    const text = newComment.trim()
    if (!text) return
    await runAction(async () => {
      await createIssueComment(activeUser.apiKey, id, text)
      setNewComment('')
    })
  }

  async function onSaveComment(commentId) {
    const text = editCommentText.trim()
    if (!text) return
    await runAction(async () => {
      await updateIssueComment(activeUser.apiKey, id, commentId, text)
      setEditingCommentId(null)
      setEditCommentText('')
    })
  }

  const currentStatus = statuses.find((s) => s.id === issue?.status?.id)

  if (loading) {
    return (
      <div className="issue-detail-page">
        <p className="issue-detail-loading">Loading issue…</p>
      </div>
    )
  }

  if (error && !issue) {
    return (
      <div className="issue-detail-page">
        <Link to="/issues" className="issue-detail-back">
          ← Back to issues
        </Link>
        <p className="issue-detail-error" role="alert">
          {error}
        </p>
      </div>
    )
  }

  if (!issue) return null

  return (
    <div className="issue-detail-page">
      <Link to="/issues" className="issue-detail-back">
        ← Back to issues
      </Link>

      {error && (
        <p className="issue-detail-error" role="alert">
          {error}
        </p>
      )}

      <div className="issue-detail-layout">
        <div className="issue-detail-main">
          <header className="issue-detail-head">
            <h1>
              <span className="issue-detail-ref">#{issue.id}</span> {issue.subject}
            </h1>
            <p className="issue-detail-kind">Issue</p>
            <IssueTagsBar
              issueId={id}
              tags={issue.tags ?? []}
              allTags={allTags}
              apiKey={activeUser.apiKey}
              disabled={busy}
              onIssueUpdated={async (updated) => {
                if (updated) {
                  setIssue(updated)
                  try {
                    const tagsData = await fetchTags(activeUser.apiKey)
                    setAllTags(Array.isArray(tagsData) ? tagsData : [])
                  } catch {
                    /* issue ja actualitzada */
                  }
                } else {
                  await loadIssue()
                }
              }}
              onError={setError}
            />
          </header>

          <section className="issue-detail-block">
            <h2>Description</h2>
            <p className="issue-detail-description">
              {issue.description?.trim() ? issue.description : 'No description.'}
            </p>
          </section>

          <section className="issue-detail-block">
            <div className="issue-detail-block-head">
              <h2>{issue.attachments?.length ?? 0} Attachments</h2>
              {isCreator && (
                <label className="btn-profile-secondary issue-attachment-upload">
                  + Add
                  <input
                    type="file"
                    hidden
                    disabled={busy}
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (!file) return
                      runAction(() => uploadIssueAttachment(activeUser.apiKey, id, file))
                    }}
                  />
                </label>
              )}
            </div>
            <ul className="issue-attachments-list">
              {issue.attachments?.length ? (
                issue.attachments.map((att) => {
                  const url = resolveMediaUrl(att.file)
                  return (
                    <li key={att.id} className="issue-attachment-item">
                      {url ? (
                        <a
                          href={url}
                          className="issue-attachment-link"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {attachmentName(att.file)}
                        </a>
                      ) : (
                        <span>{attachmentName(att.file)}</span>
                      )}
                      <span className="issue-attachment-meta">
                        {att.uploaded_by?.display_name || att.uploaded_by?.username} ·{' '}
                        {formatDateTime(att.created_at)}
                      </span>
                      {isCreator && (
                        <button
                          type="button"
                          className="issue-link-btn issue-link-btn-danger"
                          disabled={busy}
                          onClick={() =>
                            runAction(() =>
                              deleteIssueAttachment(activeUser.apiKey, id, att.id),
                            )
                          }
                        >
                          Delete
                        </button>
                      )}
                    </li>
                  )
                })
              ) : (
                <li className="issue-detail-empty">No attachments.</li>
              )}
            </ul>
          </section>

          <section className="issue-detail-block">
            <h2>Comments ({comments.length})</h2>
            <form className="issue-comment-form" onSubmit={onAddComment}>
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment…"
                disabled={busy}
              />
              <button type="submit" className="btn-profile-primary" disabled={busy || !newComment.trim()}>
                Add comment
              </button>
            </form>
            <ul className="issue-comments-list">
              {comments.length === 0 && (
                <li className="issue-detail-empty">No comments yet.</li>
              )}
              {comments.map((c) => {
                const isOwn = c.username === activeUser?.username
                const editing = editingCommentId === c.id
                return (
                  <li key={c.id} className="issue-comment-item">
                    <div className="issue-comment-head">
                      <UserAvatar
                        user={{
                          id: null,
                          username: c.username,
                          display_name: c.username,
                        }}
                        size={28}
                        showName
                      />
                      <span className="issue-comment-meta">{formatDateTime(c.created_at)}</span>
                    </div>
                    {editing ? (
                      <div className="issue-comment-edit">
                        <textarea
                          value={editCommentText}
                          onChange={(e) => setEditCommentText(e.target.value)}
                        />
                        <div className="issue-comment-actions">
                          <button
                            type="button"
                            className="btn-profile-primary"
                            disabled={busy}
                            onClick={() => onSaveComment(c.id)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="btn-profile-secondary"
                            onClick={() => {
                              setEditingCommentId(null)
                              setEditCommentText('')
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="issue-comment-body">{c.content}</p>
                    )}
                    {isOwn && !editing && (
                      <div className="issue-comment-actions">
                        <button
                          type="button"
                          className="issue-link-btn"
                          onClick={() => {
                            setEditingCommentId(c.id)
                            setEditCommentText(c.content)
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="issue-link-btn issue-link-btn-danger"
                          disabled={busy}
                          onClick={() =>
                            runAction(() => deleteIssueComment(activeUser.apiKey, id, c.id))
                          }
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="issue-detail-block">
            <h2>Activities</h2>
            <IssueActivityList issueId={id} apiKey={activeUser?.apiKey} />
          </section>
        </div>

        <aside className="issue-detail-sidebar">
          <div className="issue-side-card">
            <h3>Details</h3>
            <div className="issue-meta-list">
              <div className="issue-meta-row issue-meta-row--status">
                <span>status</span>
                <select
                  className="issue-status-select"
                  value={issue.status?.id ?? ''}
                  disabled={busy}
                  style={
                    currentStatus?.color
                      ? {
                          borderColor: currentStatus.color,
                          backgroundColor: `${currentStatus.color}18`,
                        }
                      : undefined
                  }
                  onChange={(e) => {
                    const v = e.target.value
                    runAction(() =>
                      changeIssueStatus(
                        activeUser.apiKey,
                        id,
                        v === '' ? null : Number(v),
                      ),
                    )
                  }}
                  aria-label="Change status"
                >
                  <option value="">No status</option>
                  {statuses.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                      {s.is_closed ? ' (closed)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="issue-meta-row">
                <span>type</span>
                <IssueMetaPicker
                  current={issue.type}
                  options={types}
                  disabled={busy}
                  onSelect={(typeId) =>
                    runAction(() => patchIssue(activeUser.apiKey, id, { type: typeId }))
                  }
                />
              </div>
              <div className="issue-meta-row">
                <span>severity</span>
                <IssueMetaPicker
                  current={issue.severity}
                  options={severities}
                  disabled={busy}
                  onSelect={(severityId) =>
                    runAction(() => patchIssue(activeUser.apiKey, id, { severity: severityId }))
                  }
                />
              </div>
              <div className="issue-meta-row">
                <span>priority</span>
                <IssueMetaPicker
                  current={issue.priority}
                  options={priorities}
                  disabled={busy}
                  onSelect={(priorityId) =>
                    runAction(() =>
                      patchIssue(activeUser.apiKey, id, { priority: priorityId }),
                    )
                  }
                />
              </div>
              <div className="issue-meta-row">
                <span>created</span>
                <span className="issue-meta-val">{formatDate(issue.created_at)}</span>
              </div>
              {issue.created_by && (
                <div className="issue-meta-row">
                  <span>creator</span>
                  <UserAvatar user={issue.created_by} size={24} compact linkToProfile />
                </div>
              )}
            </div>
          </div>

          <div className="issue-side-card">
            <h3>Assigned to</h3>
            {issue.assigned_to ? (
              <div className="issue-watcher-row">
                <UserAvatar user={issue.assigned_to} size={40} shape="square" linkToProfile />
                <button
                  type="button"
                  className="issue-watcher-remove"
                  title="Unassign"
                  disabled={busy}
                  onClick={() => runAction(() => assignIssue(activeUser.apiKey, id, null))}
                >
                  ×
                </button>
              </div>
            ) : (
              <p className="issue-detail-empty">Unassigned</p>
            )}
            <div className="issue-side-actions">
              <button
                type="button"
                className="btn-profile-primary issue-side-action-btn"
                disabled={busy}
                onClick={() => setShowAssignPicker(true)}
              >
                + Add assigned
              </button>
              <button
                type="button"
                className="btn-profile-primary issue-side-action-btn"
                disabled={busy}
                onClick={() => runAction(() => assignIssueToMe(activeUser.apiKey, id))}
              >
                Assign to me
              </button>
            </div>
            <IssueAssignPanel
              open={showAssignPicker}
              onClose={() => setShowAssignPicker(false)}
              users={users}
              issueId={id}
              apiKey={activeUser.apiKey}
              currentAssignedId={issue.assigned_to?.id}
              disabled={busy}
              onAssigned={() => runAction(() => loadIssue())}
              onError={setError}
            />
          </div>

          <div className="issue-side-card">
            <h3>Watchers</h3>
            {watchers.length ? (
              <ul className="issue-watchers-list">
                {watchers.map((watcher) => (
                  <li key={watcher.id} className="issue-watcher-row">
                    <UserAvatar user={watcher} size={40} shape="square" linkToProfile />
                    <button
                      type="button"
                      className="issue-watcher-remove"
                      title="Remove watcher"
                      aria-label={`Remove ${watcher.display_name || watcher.username}`}
                      disabled={busy}
                      onClick={() =>
                        runAction(() => unwatchIssue(activeUser.apiKey, id, watcher.id))
                      }
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="issue-detail-empty">No watchers yet</p>
            )}
            <div className="issue-side-actions">
              <button
                type="button"
                className="btn-profile-primary issue-side-action-btn"
                disabled={busy}
                onClick={() => setShowWatcherPicker(true)}
              >
                + Add watchers
              </button>
              <button
                type="button"
                className="btn-profile-primary issue-side-action-btn"
                disabled={busy || isWatching}
                onClick={() => runAction(() => watchIssue(activeUser.apiKey, id))}
              >
                Add me as a watcher
              </button>
            </div>
            <IssueWatchersPanel
              open={showWatcherPicker}
              onClose={() => setShowWatcherPicker(false)}
              users={users}
              watcherIds={watcherIds}
              issueId={id}
              apiKey={activeUser.apiKey}
              disabled={busy}
              onAdded={() => runAction(() => loadIssue())}
              onError={setError}
            />
          </div>

          <div className="issue-side-tools">
            <IssueDeadlineControl
              issue={issue}
              issueId={id}
              apiKey={activeUser.apiKey}
              dueDateConfigs={dueDateConfigs}
              disabled={busy}
              onUpdated={() => runAction(() => loadIssue())}
              onError={setError}
            />
            {isCreator && (
              <button
                type="button"
                className="issue-detail-delete-btn"
                title="Delete issue"
                aria-label="Delete issue"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm('Are you sure you want to delete this issue?')) return
                  runAction(async () => {
                    await deleteIssue(activeUser.apiKey, id)
                    navigate('/issues', { replace: true })
                  })
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  width="14"
                  height="14"
                  aria-hidden
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                  <path d="M6 6l1 14a1 1 0 0 0 1 .93h8a1 1 0 0 0 1-.93L18 6" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
