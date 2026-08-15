import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import UserAvatar from './UserAvatar.jsx'
import { addIssueWatchers } from '../lib/issueApi.js'
import './IssueAssignPanel.css'

export default function IssueWatchersPanel({
  open,
  onClose,
  users = [],
  watcherIds = [],
  issueId,
  apiKey,
  disabled = false,
  onAdded,
  onError,
}) {
  const [adding, setAdding] = useState(false)

  const watcherIdSet = useMemo(() => new Set(watcherIds), [watcherIds])
  const candidates = useMemo(
    () => users.filter((u) => !watcherIdSet.has(u.id)),
    [users, watcherIdSet],
  )

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  async function pickUser(userId) {
    if (disabled || adding || !apiKey) return
    setAdding(true)
    onError?.(null)
    try {
      await addIssueWatchers(apiKey, issueId, [userId])
      await onAdded?.()
    } catch (e) {
      onError?.(String(e.message || e))
    } finally {
      setAdding(false)
    }
  }

  const isDisabled = disabled || adding

  if (!open) return null

  return createPortal(
    <div
      className="issue-assign-overlay"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="issue-assign-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="issue-watchers-panel-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="issue-assign-panel-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <h2 id="issue-watchers-panel-title" className="issue-assign-panel-title">
          Add watchers
        </h2>

        <ul className="issue-assign-panel-list" role="listbox">
          {candidates.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                role="option"
                className="issue-assign-panel-option"
                disabled={isDisabled}
                onClick={() => pickUser(user.id)}
              >
                <UserAvatar user={user} size={40} shape="square" showName linkToProfile={false} />
              </button>
            </li>
          ))}
        </ul>

        {candidates.length === 0 && (
          <p className="issue-assign-panel-empty">
            {users.length === 0 ? 'No users available.' : 'Everyone is already watching.'}
          </p>
        )}
      </div>
    </div>,
    document.body,
  )
}
