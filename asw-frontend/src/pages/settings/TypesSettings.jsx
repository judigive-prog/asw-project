// CRUD de types via /api/types/ (Settings)
import { useCallback, useEffect, useState } from 'react'
import { useUser } from '../../context/UserContext.jsx'
import { createType, deleteType, fetchTypes, updateType } from '../../lib/catalogApi.js'
import ColorPicker from '../../components/settings/ColorPicker.jsx'
import { DEFAULT_CATALOG_COLOR } from '../../config/catalogColors.js'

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

// Formulari inline d'edició; el pare fa el PATCH via onSave
function TypeEditForm({ typeItem, busy, onSave, onCancel }) {
  const [name, setName] = useState(typeItem.name)
  const [color, setColor] = useState(typeItem.color || DEFAULT_CATALOG_COLOR)

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onSave({ name: trimmed, color })
  }

  return (
    <form className="settings-inline-form" onSubmit={handleSubmit}>
      <input
        className="settings-inline-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        disabled={busy}
        required
      />
      <ColorPicker value={color} onChange={setColor} disabled={busy} />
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
function CreateTypeModal({ open, busy, onClose, onCreate }) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(DEFAULT_CATALOG_COLOR)

  // En obrir el modal, buidem el formulari
  useEffect(() => {
    if (open) {
      setName('')
      setColor(DEFAULT_CATALOG_COLOR)
    }
  }, [open])

  if (!open) return null

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onCreate({ name: trimmed, color })
  }

  return (
    <div className="settings-modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="settings-modal"
        role="dialog"
        aria-labelledby="create-type-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="create-type-title" className="settings-modal-title">
          New Type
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

export default function TypesSettings() {
  const { activeUser } = useUser()

  const [types, setTypes] = useState([]) // llista GET /api/types/
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false) // POST/PATCH/DELETE en curs
  const [error, setError] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [editingId, setEditingId] = useState(null) // fila en edició

  // GET /api/types/ i actualitza la taula
  const load = useCallback(async () => {
    if (!activeUser?.apiKey) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchTypes(activeUser.apiKey)
      setTypes(Array.isArray(data) ? data : [])
    } catch (e) {
      setTypes([])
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
      await createType(activeUser.apiKey, body)
      setCreateOpen(false)
      await load()
    })
  }

  // PATCH → sortir edició → load()
  async function handleUpdate(id, body) {
    await runAction(async () => {
      await updateType(activeUser.apiKey, id, body)
      setEditingId(null)
      await load()
    })
  }

  // DELETE → load()
  async function handleDelete(typeItem) {
    if (!window.confirm(`Delete type "${typeItem.name}"?`)) return
    await runAction(async () => {
      await deleteType(activeUser.apiKey, typeItem.id)
      if (editingId === typeItem.id) setEditingId(null)
      await load()
    })
  }

  return (
    <>
      <div className="settings-header">
        <div>
          <h2>Types</h2>
          <p className="settings-header-desc">Specify the types your issues could be</p>
        </div>
        <button
          type="button"
          className="settings-btn-primary"
          disabled={busy}
          onClick={() => setCreateOpen(true)}
        >
          + New Type
        </button>
      </div>

      {error && (
        <p className="settings-error" role="alert">
          {error}
        </p>
      )}

      {loading && <p className="settings-status">Loading…</p>}

      {!loading && (
        <table className="settings-table">
          <thead>
            <tr>
              <th style={{ width: 60 }}>Color</th>
              <th>Name</th>
              <th style={{ width: 120 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {types.length === 0 ? (
              <tr>
                <td colSpan={3} className="settings-table-empty">
                  No types defined yet.
                </td>
              </tr>
            ) : (
              types.map((typeItem) => (
                <tr key={typeItem.id} className="settings-table-row">
                  <td>
                    <span
                      className="settings-color-dot"
                      style={{ backgroundColor: typeItem.color || DEFAULT_CATALOG_COLOR }}
                      aria-hidden
                    />
                  </td>
                  <td className="settings-name-cell">
                    {editingId === typeItem.id ? (
                      <TypeEditForm
                        typeItem={typeItem}
                        busy={busy}
                        onSave={(body) => handleUpdate(typeItem.id, body)}
                        onCancel={() => setEditingId(null)}
                      />
                    ) : (
                      <>
                        <span className="settings-display-name">{typeItem.name}</span>
                        <button
                          type="button"
                          className="settings-btn-row-edit"
                          disabled={busy}
                          onClick={() => setEditingId(typeItem.id)}
                        >
                          Edit
                        </button>
                      </>
                    )}
                  </td>
                  <td className="settings-actions-cell">
                    <button
                      type="button"
                      className="settings-btn-row-delete"
                      disabled={busy || editingId === typeItem.id}
                      title="Delete Type"
                      aria-label={`Delete ${typeItem.name}`}
                      onClick={() => handleDelete(typeItem)}
                    >
                      <TrashIcon />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      <CreateTypeModal
        open={createOpen}
        busy={busy}
        onClose={() => !busy && setCreateOpen(false)}
        onCreate={handleCreate}
      />
    </>
  )
}
