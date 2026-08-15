// CRUD de due dates via /api/due-dates/ (Settings)
import { useCallback, useEffect, useState } from 'react'
import { useUser } from '../../context/UserContext.jsx'
import {
  createDueDate,
  deleteDueDate,
  fetchDueDates,
  updateDueDate,
} from '../../lib/catalogApi.js'
import ColorPicker from '../../components/settings/ColorPicker.jsx'
import { DEFAULT_CATALOG_COLOR } from '../../config/catalogColors.js'

const BEFORE_AFTER_OPTIONS = [
  { value: '', label: '— None —' },
  { value: 'before', label: 'Before' },
  { value: 'after', label: 'After' },
]

function formatBeforeAfter(value) {
  if (value === 'before') return 'Before'
  if (value === 'after') return 'After'
  return '—'
}

function buildDueDateBody(name, color, daysInput, beforeAfter) {
  const trimmed = name.trim()
  const daysStr = String(daysInput ?? '').trim()
  let days_to_due_date = null
  if (daysStr !== '') {
    const n = Number(daysStr)
    if (!Number.isInteger(n) || n < 0) {
      throw new Error('Days to due date must be a whole number ≥ 0')
    }
    days_to_due_date = n
  }
  const before_after =
    beforeAfter === 'before' || beforeAfter === 'after' ? beforeAfter : null
  return { name: trimmed, color, days_to_due_date, before_after }
}

function TrashIcon() {
  return (
    <svg
      className="settings-icon-trash"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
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

function DueDateFields({ name, setName, days, setDays, beforeAfter, setBeforeAfter, color, setColor, busy }) {
  return (
    <>
      <input
        className="settings-inline-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name"
        disabled={busy}
        required
      />
      <div className="settings-due-date-row">
        <input
          className="settings-inline-input settings-inline-input--narrow"
          type="number"
          min="0"
          step="1"
          value={days}
          onChange={(e) => setDays(e.target.value)}
          placeholder="Days"
          disabled={busy}
        />
        <select
          className="settings-field-select"
          value={beforeAfter}
          onChange={(e) => setBeforeAfter(e.target.value)}
          disabled={busy}
        >
          {BEFORE_AFTER_OPTIONS.map((opt) => (
            <option key={opt.value || 'none'} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      <ColorPicker value={color} onChange={setColor} disabled={busy} />
    </>
  )
}

// Formulari inline d'edició; el pare fa el PATCH via onSave
function DueDateEditForm({ item, busy, onSave, onCancel, onValidationError }) {
  const [name, setName] = useState(item.name)
  const [days, setDays] = useState(
    item.days_to_due_date != null ? String(item.days_to_due_date) : '',
  )
  const [beforeAfter, setBeforeAfter] = useState(item.before_after || '')
  const [color, setColor] = useState(item.color || DEFAULT_CATALOG_COLOR)

  function handleSubmit(e) {
    e.preventDefault()
    try {
      onSave(buildDueDateBody(name, color, days, beforeAfter))
    } catch (err) {
      onValidationError?.(String(err.message || err))
    }
  }

  return (
    <form className="settings-inline-form" onSubmit={handleSubmit}>
      <DueDateFields
        name={name}
        setName={setName}
        days={days}
        setDays={setDays}
        beforeAfter={beforeAfter}
        setBeforeAfter={setBeforeAfter}
        color={color}
        setColor={setColor}
        busy={busy}
      />
      <div className="settings-inline-actions">
        <button type="submit" className="settings-btn-inline-save" disabled={busy}>
          Save
        </button>
        <button type="button" className="settings-btn-inline-cancel" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

// Modal de creació; estat local i el pare rep les dades amb onCreate (POST)
function CreateDueDateModal({ open, busy, onClose, onCreate, onValidationError }) {
  const [name, setName] = useState('')
  const [days, setDays] = useState('')
  const [beforeAfter, setBeforeAfter] = useState('')
  const [color, setColor] = useState(DEFAULT_CATALOG_COLOR)

  // En obrir el modal, buidem el formulari
  useEffect(() => {
    if (open) {
      setName('')
      setDays('')
      setBeforeAfter('')
      setColor(DEFAULT_CATALOG_COLOR)
    }
  }, [open])

  if (!open) return null

  function handleSubmit(e) {
    e.preventDefault()
    try {
      onCreate(buildDueDateBody(name, color, days, beforeAfter))
    } catch (err) {
      onValidationError?.(String(err.message || err))
    }
  }

  return (
    <div className="settings-modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="settings-modal settings-modal--wide"
        role="dialog"
        aria-labelledby="create-due-date-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="create-due-date-title" className="settings-modal-title">
          New Due Date Config
        </h2>
        <form className="settings-modal-form" onSubmit={handleSubmit}>
          <label className="settings-field">
            <span className="settings-field-label">Name</span>
            <input
              className="settings-field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={busy}
              required
              autoFocus
            />
          </label>
          <div className="settings-create-grid">
            <label className="settings-field">
              <span className="settings-field-label">Days to due date</span>
              <input
                className="settings-field-input"
                type="number"
                min="0"
                step="1"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                disabled={busy}
              />
            </label>
            <label className="settings-field">
              <span className="settings-field-label">Before/after</span>
              <select
                className="settings-field-input settings-field-select"
                value={beforeAfter}
                onChange={(e) => setBeforeAfter(e.target.value)}
                disabled={busy}
              >
                {BEFORE_AFTER_OPTIONS.map((opt) => (
                  <option key={opt.value || 'none'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="settings-field">
            <span className="settings-field-label">Select Color</span>
            <ColorPicker value={color} onChange={setColor} disabled={busy} />
          </div>
          <div className="settings-modal-actions">
            <button type="button" className="settings-btn-secondary" disabled={busy} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="settings-btn-primary" disabled={busy}>
              Done
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function DueDatesSettings() {
  const { activeUser } = useUser()

  const [dueDates, setDueDates] = useState([]) // llista GET /api/due-dates/
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false) // POST/PATCH/DELETE en curs
  const [error, setError] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [editingId, setEditingId] = useState(null) // fila en edició

  // GET /api/due-dates/ i actualitza la taula
  const load = useCallback(async () => {
    if (!activeUser?.apiKey) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchDueDates(activeUser.apiKey)
      setDueDates(Array.isArray(data) ? data : [])
    } catch (e) {
      setDueDates([])
      setError(String(e.message || e))
    } finally {
      setLoading(false)
    }
  }, [activeUser?.apiKey])

  useEffect(() => {
    load()
  }, [load])

  // Activa busy i gestiona errors durant POST/PATCH/DELETE
  async function runAction(fn) {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError(String(e.message || e))
      throw e
    } finally {
      setBusy(false)
    }
  }

  // POST → tancar modal → load()
  async function handleCreate(body) {
    await runAction(async () => {
      await createDueDate(activeUser.apiKey, body)
      setCreateOpen(false)
      await load()
    })
  }

  // PATCH → sortir edició → load()
  async function handleUpdate(id, body) {
    await runAction(async () => {
      await updateDueDate(activeUser.apiKey, id, body)
      setEditingId(null)
      await load()
    })
  }

  // DELETE → load()
  async function handleDelete(item) {
    if (!window.confirm(`Delete configuration "${item.name}"?`)) return
    await runAction(async () => {
      await deleteDueDate(activeUser.apiKey, item.id)
      if (editingId === item.id) setEditingId(null)
      await load()
    })
  }

  return (
    <>
      <div className="settings-header">
        <div>
          <h2>Due Dates</h2>
          <p className="settings-header-desc">
            Specify the due dates status your issues will go through if selected
          </p>
        </div>
        <button
          type="button"
          className="settings-btn-primary"
          disabled={busy}
          onClick={() => setCreateOpen(true)}
        >
          + New Due Date Config
        </button>
      </div>

      {error && (
        <p className="settings-error" role="alert">
          {error}
        </p>
      )}

      {loading && <p className="settings-status">Loading…</p>}

      {!loading && (
        <div className="settings-table-wrap">
          <table className="settings-table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>Color</th>
                <th>Name</th>
                <th style={{ width: 100 }}>Days</th>
                <th style={{ width: 100 }}>Before/after</th>
                <th style={{ width: 120 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {dueDates.length === 0 ? (
                <tr>
                  <td colSpan={5} className="settings-table-empty">
                    No due date configurations defined yet.
                  </td>
                </tr>
              ) : (
                dueDates.map((item) => (
                  <tr key={item.id} className="settings-table-row">
                    <td>
                      <span
                        className="settings-color-dot"
                        style={{ backgroundColor: item.color || DEFAULT_CATALOG_COLOR }}
                        aria-hidden
                      />
                    </td>
                    <td className="settings-name-cell">
                      {editingId === item.id ? (
                        <DueDateEditForm
                          item={item}
                          busy={busy}
                          onSave={(body) => handleUpdate(item.id, body)}
                          onCancel={() => setEditingId(null)}
                          onValidationError={setError}
                        />
                      ) : (
                        <>
                          <span className="settings-display-name">{item.name}</span>
                          <button
                            type="button"
                            className="settings-btn-row-edit"
                            disabled={busy}
                            onClick={() => setEditingId(item.id)}
                          >
                            Edit
                          </button>
                        </>
                      )}
                    </td>
                    <td>{item.days_to_due_date != null ? item.days_to_due_date : '—'}</td>
                    <td>{formatBeforeAfter(item.before_after)}</td>
                    <td className="settings-actions-cell">
                      <button
                        type="button"
                        className="settings-btn-row-delete"
                        disabled={busy || editingId === item.id}
                        title="Delete Due Date"
                        aria-label={`Delete ${item.name}`}
                        onClick={() => handleDelete(item)}
                      >
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <CreateDueDateModal
        open={createOpen}
        busy={busy}
        onClose={() => !busy && setCreateOpen(false)}
        onCreate={handleCreate}
        onValidationError={setError}
      />
    </>
  )
}
