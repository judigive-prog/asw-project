import { useEffect, useMemo, useRef, useState } from 'react'
import ColorPicker from './settings/ColorPicker.jsx'
import { DEFAULT_CATALOG_COLOR } from '../config/catalogColors.js'
import { addIssueTag, removeIssueTag } from '../lib/issueApi.js'
import './IssueTagsBar.css'

function normalizeName(value) {
  return value.trim().toLowerCase()
}

export default function IssueTagsBar({
  issueId,
  tags = [],
  allTags = [],
  apiKey,
  disabled = false,
  onIssueUpdated,
  onError,
}) {
  const [showForm, setShowForm] = useState(false)
  const [query, setQuery] = useState('')
  const [color, setColor] = useState(DEFAULT_CATALOG_COLOR)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)

  const issueTagIds = useMemo(() => new Set(tags.map((t) => t.id)), [tags])

  const suggestions = useMemo(() => {
    const q = normalizeName(query)
    if (!q) return []
    return allTags
      .filter((t) => normalizeName(t.name).includes(q) && !issueTagIds.has(t.id))
      .slice(0, 8)
  }, [allTags, query, issueTagIds])

  const exactExisting = useMemo(() => {
    const q = normalizeName(query)
    if (!q) return null
    return allTags.find((t) => normalizeName(t.name) === q) ?? null
  }, [allTags, query])

  const isNewTag = Boolean(query.trim()) && !exactExisting

  useEffect(() => {
    if (showForm) inputRef.current?.focus()
  }, [showForm])

  function resetForm() {
    setShowForm(false)
    setQuery('')
    setColor(DEFAULT_CATALOG_COLOR)
  }

  async function runTagAction(fn) {
    if (!apiKey || disabled) return
    setBusy(true)
    onError?.(null)
    try {
      const updated = await fn()
      if (updated) onIssueUpdated?.(updated)
      else await onIssueUpdated?.()
      resetForm()
    } catch (e) {
      onError?.(String(e.message || e))
    } finally {
      setBusy(false)
    }
  }

  function handleAddExisting(tag) {
    if (issueTagIds.has(tag.id)) return
    runTagAction(() => addIssueTag(apiKey, issueId, { tag_id: tag.id }))
  }

  function handleAddFromInput() {
    const trimmed = query.trim()
    if (!trimmed) return

    if (exactExisting) {
      handleAddExisting(exactExisting)
      return
    }

    runTagAction(() => addIssueTag(apiKey, issueId, { name: trimmed, color }))
  }

  async function handleRemoveTag(tagId) {
    if (!apiKey || disabled) return
    setBusy(true)
    onError?.(null)
    try {
      await removeIssueTag(apiKey, issueId, tagId)
      await onIssueUpdated?.()
    } catch (e) {
      onError?.(String(e.message || e))
    } finally {
      setBusy(false)
    }
  }

  const formDisabled = disabled || busy

  return (
    <div className="issue-tags-bar">
      {tags.map((tag) => (
        <span
          key={tag.id}
          className="issue-tag-chip"
          style={{ backgroundColor: tag.color || '#888888' }}
        >
          {tag.name}
          <button
            type="button"
            className="issue-tag-chip-remove"
            disabled={formDisabled}
            aria-label={`Remove tag ${tag.name}`}
            onClick={() => handleRemoveTag(tag.id)}
          >
            ×
          </button>
        </span>
      ))}

      {!showForm ? (
        <button
          type="button"
          className="issue-tag-add-btn"
          disabled={disabled}
          onClick={() => setShowForm(true)}
        >
          + Add Tag
        </button>
      ) : (
        <div className="issue-tag-form">
          <input
            ref={inputRef}
            type="text"
            className="issue-tag-input"
            placeholder="Tag name..."
            value={query}
            disabled={formDisabled}
            autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddFromInput()
              }
              if (e.key === 'Escape') resetForm()
            }}
          />

          {suggestions.length > 0 && (
            <ul className="issue-tag-suggestions" role="listbox">
              {suggestions.map((tag) => (
                <li key={tag.id}>
                  <button
                    type="button"
                    role="option"
                    className="issue-tag-suggestion"
                    disabled={formDisabled}
                    onClick={() => handleAddExisting(tag)}
                  >
                    <span
                      className="issue-tag-suggestion-dot"
                      style={{ backgroundColor: tag.color }}
                      aria-hidden
                    />
                    {tag.name}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {isNewTag && (
            <div className="issue-tag-color-row">
              <span className="issue-tag-color-label">Color</span>
              <ColorPicker value={color} onChange={setColor} disabled={formDisabled} />
            </div>
          )}

          <div className="issue-tag-form-actions">
            <button
              type="button"
              className="issue-tag-save-btn"
              disabled={formDisabled || !query.trim()}
              onClick={handleAddFromInput}
            >
              Add
            </button>
            <button
              type="button"
              className="issue-tag-cancel-btn"
              disabled={formDisabled}
              onClick={resetForm}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
