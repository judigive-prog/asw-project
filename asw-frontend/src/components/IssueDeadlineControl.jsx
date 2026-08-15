import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { computeDueDateConfig, toDateInputValue } from '../lib/issueDueDateConfig.js'
import { clearIssueDeadline, setIssueDeadline } from '../lib/issueApi.js'
import './IssueDeadlineModal.css'

function ClockIcon() {
  return (
    <svg
      className="issue-deadline-trigger-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="18"
      height="18"
      aria-hidden
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M6 6l1 14a1 1 0 0 0 1 .93h8a1 1 0 0 0 1-.93L18 6" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  )
}

function DeadlineModal({
  open,
  onClose,
  issueId,
  apiKey,
  dueDate,
  dueDateReason,
  savedDueDateConfig,
  dueDateConfigs,
  disabled,
  onUpdated,
  onError,
}) {
  const [date, setDate] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setDate(toDateInputValue(dueDate))
    setReason(dueDateReason || '')
  }, [open, dueDate, dueDateReason])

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

  const previewConfig = useMemo(() => {
    if (!date) return null
    const saved = toDateInputValue(dueDate)
    if (saved && saved === date && savedDueDateConfig) {
      return savedDueDateConfig
    }
    return computeDueDateConfig(date, dueDateConfigs)
  }, [date, dueDate, savedDueDateConfig, dueDateConfigs])

  async function handleSave(e) {
    e.preventDefault()
    if (!date || !apiKey || saving || disabled) return
    setSaving(true)
    onError?.(null)
    try {
      await setIssueDeadline(apiKey, issueId, date, reason.trim())
      await onUpdated?.()
      onClose()
    } catch (err) {
      onError?.(String(err.message || err))
    } finally {
      setSaving(false)
    }
  }

  async function handleClear() {
    if (!apiKey || saving || disabled) return
    if (!window.confirm('Remove the due date from this issue?')) return
    setSaving(true)
    onError?.(null)
    try {
      await clearIssueDeadline(apiKey, issueId)
      setDate('')
      setReason('')
      await onUpdated?.()
      onClose()
    } catch (err) {
      onError?.(String(err.message || err))
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const formDisabled = disabled || saving
  const hasExistingDueDate = Boolean(toDateInputValue(dueDate))

  return createPortal(
    <div className="issue-deadline-overlay" role="presentation" onClick={onClose}>
      <div
        className="issue-deadline-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="issue-deadline-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="issue-deadline-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <h2 id="issue-deadline-title" className="issue-deadline-title">
          Set due date
        </h2>

        {dueDate && (
          <p className="issue-deadline-current">
            Current date: {new Date(`${toDateInputValue(dueDate)}T12:00:00`).toLocaleDateString('en-GB')}
          </p>
        )}

        <form className="issue-deadline-form" onSubmit={handleSave}>
          <label htmlFor="issue-deadline-date">Select date</label>
          <input
            id="issue-deadline-date"
            type="date"
            className="issue-deadline-date"
            value={date}
            disabled={formDisabled}
            required
            onChange={(e) => setDate(e.target.value)}
          />

          <label htmlFor="issue-deadline-reason">Reason for the due date</label>
          <textarea
            id="issue-deadline-reason"
            className="issue-deadline-reason"
            placeholder="Why does this issue need a due date?"
            value={reason}
            disabled={formDisabled}
            onChange={(e) => setReason(e.target.value)}
          />

          {date && (
            <div className="issue-deadline-preview">
              {previewConfig ? (
                <>
                  <span
                    className="issue-deadline-preview-dot"
                    style={{ backgroundColor: previewConfig.color }}
                    aria-hidden
                  />
                  <span>
                    Configuration: <strong>{previewConfig.name}</strong>
                  </span>
                </>
              ) : (
                <span>No due date configuration matches this date.</span>
              )}
            </div>
          )}

          <div className="issue-deadline-actions">
            <button type="submit" className="issue-deadline-save" disabled={formDisabled || !date}>
              {saving ? 'Saving…' : 'Save'}
            </button>
            {hasExistingDueDate ? (
              <div className="issue-deadline-delete-wrap">
                <button
                  type="button"
                  className="issue-deadline-delete"
                  disabled={formDisabled}
                  title="Delete due date"
                  aria-label="Delete due date"
                  onClick={handleClear}
                >
                  <TrashIcon />
                </button>
              </div>
            ) : null}
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}

export default function IssueDeadlineControl({
  issue,
  issueId,
  apiKey,
  dueDateConfigs = [],
  disabled = false,
  onUpdated,
  onError,
}) {
  const [open, setOpen] = useState(false)

  const config = issue?.due_date_config
  const hasDueDate = Boolean(issue?.due_date)

  const triggerStyle = hasDueDate
    ? config?.color
      ? { backgroundColor: config.color, borderColor: config.color, color: '#fff' }
      : { backgroundColor: '#e8a83a', borderColor: '#cf9228', color: '#fff' }
    : undefined

  return (
    <>
      <button
        type="button"
        className={`issue-deadline-trigger${hasDueDate ? ' issue-deadline-trigger--set' : ''}`}
        style={triggerStyle}
        disabled={disabled}
        title={hasDueDate ? `Deadline: ${toDateInputValue(issue.due_date)}` : 'Deadline'}
        aria-label="Set due date"
        onClick={() => setOpen(true)}
      >
        <ClockIcon />
      </button>

      <DeadlineModal
        open={open}
        onClose={() => setOpen(false)}
        issueId={issueId}
        apiKey={apiKey}
        dueDate={issue?.due_date}
        dueDateReason={issue?.due_date_reason}
        savedDueDateConfig={issue?.due_date_config}
        dueDateConfigs={dueDateConfigs}
        disabled={disabled}
        onUpdated={onUpdated}
        onError={onError}
      />
    </>
  )
}
