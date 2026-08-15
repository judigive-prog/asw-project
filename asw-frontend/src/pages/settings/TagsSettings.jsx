// CRUD de tags via /api/tags/ (Settings)
import { useCallback, useEffect, useState } from 'react'
import { useUser } from '../../context/UserContext.jsx'
import { createTag, deleteTag, fetchTags, updateTag } from '../../lib/catalogApi.js'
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
function TagEditForm({ tag, busy, onSave, onCancel }) {
  const [name, setName] = useState(tag.name)
  const [color, setColor] = useState(tag.color || DEFAULT_CATALOG_COLOR)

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
function CreateTagModal({ open, busy, onClose, onCreate }) {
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
        aria-labelledby="create-tag-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="create-tag-title" className="settings-modal-title">
          New Tag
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

export default function TagsSettings() {
  const { activeUser } = useUser()

  const [tags, setTags] = useState([]) // llista GET /api/tags/
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false) // POST/PATCH/DELETE en curs
  const [error, setError] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [editingId, setEditingId] = useState(null) // fila en edició

  // GET /api/tags/ i actualitza la taula
  const load = useCallback(async () => {
    if (!activeUser?.apiKey) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchTags(activeUser.apiKey)
      setTags(Array.isArray(data) ? data : [])
    } catch (e) {
      setTags([])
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
      await createTag(activeUser.apiKey, body)
      setCreateOpen(false)
      await load()
    })
  }

  // PATCH → sortir edició → load()
  async function handleUpdate(id, body) {
    await runAction(async () => {
      await updateTag(activeUser.apiKey, id, body)
      setEditingId(null)
      await load()
    })
  }

  // DELETE → load()
  async function handleDelete(tag) {
    if (!window.confirm(`Delete tag "${tag.name}"?`)) return
    await runAction(async () => {
      await deleteTag(activeUser.apiKey, tag.id)
      if (editingId === tag.id) setEditingId(null)
      await load()
    })
  }

  return (
    <>
      <div className="settings-header">
        <div>
          <h2>Tags</h2>
          <p className="settings-header-desc">View and edit the color of your tags</p>
        </div>
        <button
          type="button"
          className="settings-btn-primary"
          disabled={busy}
          onClick={() => setCreateOpen(true)}
        >
          + New Tag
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
            {tags.length === 0 ? (
              <tr>
                <td colSpan={3} className="settings-table-empty">
                  No tags defined yet.
                </td>
              </tr>
            ) : (
              tags.map((t) => (
                <tr key={t.id} className="settings-table-row">
                  <td>
                    <span
                      className="settings-color-dot"
                      style={{ backgroundColor: t.color || DEFAULT_CATALOG_COLOR }}
                      aria-hidden
                    />
                  </td>
                  <td className="settings-name-cell">
                    {editingId === t.id ? (
                      <TagEditForm
                        tag={t}
                        busy={busy}
                        onSave={(body) => handleUpdate(t.id, body)}
                        onCancel={() => setEditingId(null)}
                      />
                    ) : (
                      <>
                        <span className="settings-display-name">{t.name}</span>
                        <button
                          type="button"
                          className="settings-btn-row-edit"
                          disabled={busy}
                          onClick={() => setEditingId(t.id)}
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
                      disabled={busy || editingId === t.id}
                      title="Delete Tag"
                      aria-label={`Delete ${t.name}`}
                      onClick={() => handleDelete(t)}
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

      <CreateTagModal
        open={createOpen}
        busy={busy}
        onClose={() => !busy && setCreateOpen(false)}
        onCreate={handleCreate}
      />
    </>
  )
}
