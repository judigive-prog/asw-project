import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  bulkCreateIssues,
  parseBulkInsertErrors,
  parseBulkSubjectsText,
} from '../lib/issueApi.js'
import './BulkInsertModal.css'

export default function BulkInsertModal({ open, onClose, apiKey, onSuccess }) {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)
  const [lineErrors, setLineErrors] = useState({})

  const subjects = useMemo(() => parseBulkSubjectsText(text), [text])

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape' && !saving) onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose, saving])

  useEffect(() => {
    if (open) return
    setText('')
    setFormError(null)
    setLineErrors({})
    setSaving(false)
  }, [open])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!apiKey || saving) return

    setFormError(null)
    setLineErrors({})

    if (subjects.length === 0) {
      setFormError('Enter at least one issue name (one per line).')
      return
    }

    setSaving(true)
    try {
      await bulkCreateIssues(apiKey, subjects)
      onSuccess?.()
      onClose()
    } catch (err) {
      if (err.status === 400 && err.data != null) {
        const mapped = parseBulkInsertErrors(err.data, subjects.length)
        if (Object.keys(mapped).length > 0) {
          setLineErrors(mapped)
          setFormError(
            (typeof err.data === 'object' && err.data.detail) ||
              'Some lines have errors. Fix them and try again.',
          )
        } else {
          setFormError(String(err.message || err))
        }
      } else {
        setFormError(String(err.message || err))
      }
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return createPortal(
    <div
      className="bulk-insert-overlay"
      role="presentation"
      onClick={() => !saving && onClose()}
    >
      <div
        className="bulk-insert-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-insert-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="bulk-insert-close"
          onClick={onClose}
          disabled={saving}
          aria-label="Close"
        >
          ×
        </button>
        <h2 id="bulk-insert-title" className="bulk-insert-title">
          New bulk insert
        </h2>

        <form className="bulk-insert-form" onSubmit={handleSubmit}>
          <label className="bulk-insert-label" htmlFor="bulk-issues-text">
            One item per line
          </label>
          <textarea
            id="bulk-issues-text"
            className={`bulk-insert-textarea${Object.keys(lineErrors).length ? ' bulk-insert-textarea--error' : ''}`}
            rows={10}
            placeholder="One item per line…"
            value={text}
            disabled={saving}
            onChange={(e) => {
              setText(e.target.value)
              setLineErrors({})
              setFormError(null)
            }}
          />

          {subjects.length > 0 && (
            <p className="bulk-insert-count">
              {subjects.length} issue{subjects.length === 1 ? '' : 's'} to create
            </p>
          )}

          {Object.keys(lineErrors).length > 0 && (
            <ul className="bulk-insert-line-errors" role="alert">
              {Object.entries(lineErrors)
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([idx, msg]) => (
                  <li key={idx}>
                    Line {Number(idx) + 1} ({subjects[Number(idx)] || '?'}): {msg}
                  </li>
                ))}
            </ul>
          )}

          {formError && (
            <p className="bulk-insert-form-error" role="alert">
              {formError}
            </p>
          )}

          <div className="bulk-insert-actions">
            <button
              type="button"
              className="bulk-insert-btn bulk-insert-btn-cancel"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="bulk-insert-btn bulk-insert-btn-save" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
