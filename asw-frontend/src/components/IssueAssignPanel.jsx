import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import UserAvatar from './UserAvatar.jsx'
import { assignIssue } from '../lib/issueApi.js'
import './IssueAssignPanel.css'

export default function IssueAssignPanel({
  open,
  onClose,
  users = [],
  issueId,
  apiKey,
  currentAssignedId,
  disabled = false,
  onAssigned,
  onError,
}) {
  const [assigning, setAssigning] = useState(false)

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
    if (disabled || assigning || !apiKey) return
    setAssigning(true)
    onError?.(null)
    try {
      await assignIssue(apiKey, issueId, userId)
      await onAssigned?.()
      onClose()
    } catch (e) {
      onError?.(String(e.message || e))
    } finally {
      setAssigning(false)
    }
  }

  const isDisabled = disabled || assigning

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
        aria-labelledby="issue-assign-panel-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="issue-assign-panel-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <h2 id="issue-assign-panel-title" className="issue-assign-panel-title">
          Add assigned
        </h2>

        <ul className="issue-assign-panel-list" role="listbox">
          <li>
            <button
              type="button"
              role="option"
              className={`issue-assign-panel-option${
                currentAssignedId == null ? ' issue-assign-panel-option--active' : ''
              }`}
              disabled={isDisabled}
              aria-selected={currentAssignedId == null}
              onClick={() => pickUser(null)}
            >
              <span className="issue-assign-panel-unassigned">Unassigned</span>
            </button>
          </li>
          {users.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                role="option"
                className={`issue-assign-panel-option${
                  currentAssignedId === user.id ? ' issue-assign-panel-option--active' : ''
                }`}
                disabled={isDisabled}
                aria-selected={currentAssignedId === user.id}
                onClick={() => pickUser(user.id)}
              >
                <UserAvatar
                  user={user}
                  size={40}
                  shape="square"
                  showName
                  linkToProfile={false}
                />
              </button>
            </li>
          ))}
        </ul>

        {users.length === 0 && (
          <p className="issue-assign-panel-empty">No users available.</p>
        )}
      </div>
    </div>,
    document.body,
  )
}
