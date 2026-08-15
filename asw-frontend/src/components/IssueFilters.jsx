import { useState } from 'react'
import './IssueFilters.css'

export default function IssueFilters({
  types = [],
  severities = [],
  priorities = [],
  statuses = [],
  users = [],
  tags = [],
  selectedFilters = {},
  onFilterChange,
}) {
  const [isOpen, setIsOpen] = useState(false)

  const hasActiveFilters =
    (selectedFilters.types?.length ?? 0) > 0 ||
    (selectedFilters.severities?.length ?? 0) > 0 ||
    (selectedFilters.priorities?.length ?? 0) > 0 ||
    (selectedFilters.statuses?.length ?? 0) > 0 ||
    (selectedFilters.assignedTo?.length ?? 0) > 0 ||
    (selectedFilters.tags?.length ?? 0) > 0 ||
    (selectedFilters.createdBy?.length ?? 0) > 0

  function toggleFilter(filterType, value) {
    const current = selectedFilters[filterType] || []
    const updated = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value]
    onFilterChange({ ...selectedFilters, [filterType]: updated })
  }

  function removeFilter(filterType, value) {
    const current = selectedFilters[filterType] || []
    const updated = current.filter((v) => v !== value)
    onFilterChange({ ...selectedFilters, [filterType]: updated })
  }

  function clearAllFilters() {
    onFilterChange({
      types: [],
      severities: [],
      priorities: [],
      statuses: [],
      assignedTo: [],
      tags: [],
      createdBy: [],
    })
  }

  return (
    <div className="issues-filters-wrapper">
      <details className={`issues-filters-dropdown${hasActiveFilters ? ' issues-filters-dropdown-active' : ''}`} open={isOpen} onToggle={(e) => setIsOpen(e.currentTarget.open)}>
        <summary className="issues-filters-btn">
          <span className="issues-filters-label">Filters</span>
          {hasActiveFilters && <span className="issues-filters-badge">{Object.values(selectedFilters).flat().length}</span>}
        </summary>

        <div className="issues-filters-panel">
          {hasActiveFilters && (
            <div className="issues-filters-selected">
              {(selectedFilters.types || []).map((name) => (
                <span key={`type-${name}`} className="issues-filter-chip">
                  Type: <strong>{name}</strong>
                  <button type="button" onClick={() => removeFilter('types', name)} aria-label={`Remove type filter: ${name}`}>
                    ×
                  </button>
                </span>
              ))}
              {(selectedFilters.severities || []).map((name) => (
                <span key={`severity-${name}`} className="issues-filter-chip">
                  Severity: <strong>{name}</strong>
                  <button type="button" onClick={() => removeFilter('severities', name)} aria-label={`Remove severity filter: ${name}`}>
                    ×
                  </button>
                </span>
              ))}
              {(selectedFilters.priorities || []).map((name) => (
                <span key={`priority-${name}`} className="issues-filter-chip">
                  Priority: <strong>{name}</strong>
                  <button type="button" onClick={() => removeFilter('priorities', name)} aria-label={`Remove priority filter: ${name}`}>
                    ×
                  </button>
                </span>
              ))}
              {(selectedFilters.statuses || []).map((name) => (
                <span key={`status-${name}`} className="issues-filter-chip">
                  Status: <strong>{name}</strong>
                  <button type="button" onClick={() => removeFilter('statuses', name)} aria-label={`Remove status filter: ${name}`}>
                    ×
                  </button>
                </span>
              ))}
              {(selectedFilters.assignedTo || []).map((id) => {
                const user = users.find((u) => u.id === id)
                return (
                  <span key={`assigned-${id}`} className="issues-filter-chip">
                    Assigned: <strong>{user?.display_name || user?.username || id}</strong>
                    <button type="button" onClick={() => removeFilter('assignedTo', id)} aria-label={`Remove assigned filter`}>
                      ×
                    </button>
                  </span>
                )
              })}
              {(selectedFilters.tags || []).map((id) => {
                const tag = tags.find((t) => t.id === id)
                return (
                  <span key={`tag-${id}`} className="issues-filter-chip">
                    Tag: <strong>{tag?.name || id}</strong>
                    <button type="button" onClick={() => removeFilter('tags', id)} aria-label={`Remove tag filter`}>
                      ×
                    </button>
                  </span>
                )
              })}
              {(selectedFilters.createdBy || []).map((id) => {
                const user = users.find((u) => u.id === id)
                return (
                  <span key={`created-${id}`} className="issues-filter-chip">
                    Created by: <strong>{user?.display_name || user?.username || id}</strong>
                    <button type="button" onClick={() => removeFilter('createdBy', id)} aria-label={`Remove created by filter`}>
                      ×
                    </button>
                  </span>
                )
              })}
            </div>
          )}

          <div className="issues-filters-groups">
            {types.length > 0 && (
              <fieldset className="issues-filter-group">
                <legend className="issues-filter-group-title">Type</legend>
                <div className="issues-filter-options">
                  {types.map((type) => (
                    <label key={type.id} className="issues-filter-checkbox">
                      <input
                        type="checkbox"
                        checked={(selectedFilters.types || []).includes(type.name)}
                        onChange={() => toggleFilter('types', type.name)}
                      />
                      <span>{type.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {severities.length > 0 && (
              <fieldset className="issues-filter-group">
                <legend className="issues-filter-group-title">Severity</legend>
                <div className="issues-filter-options">
                  {severities.map((severity) => (
                    <label key={severity.id} className="issues-filter-checkbox">
                      <input
                        type="checkbox"
                        checked={(selectedFilters.severities || []).includes(severity.name)}
                        onChange={() => toggleFilter('severities', severity.name)}
                      />
                      <span>{severity.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {priorities.length > 0 && (
              <fieldset className="issues-filter-group">
                <legend className="issues-filter-group-title">Priority</legend>
                <div className="issues-filter-options">
                  {priorities.map((priority) => (
                    <label key={priority.id} className="issues-filter-checkbox">
                      <input
                        type="checkbox"
                        checked={(selectedFilters.priorities || []).includes(priority.name)}
                        onChange={() => toggleFilter('priorities', priority.name)}
                      />
                      <span>{priority.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {statuses.length > 0 && (
              <fieldset className="issues-filter-group">
                <legend className="issues-filter-group-title">Status</legend>
                <div className="issues-filter-options">
                  {statuses.map((status) => (
                    <label key={status.id} className="issues-filter-checkbox">
                      <input
                        type="checkbox"
                        checked={(selectedFilters.statuses || []).includes(status.name)}
                        onChange={() => toggleFilter('statuses', status.name)}
                      />
                      <span>{status.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {users.length > 0 && (
              <fieldset className="issues-filter-group">
                <legend className="issues-filter-group-title">Assigned to</legend>
                <div className="issues-filter-options">
                  {users.map((user) => (
                    <label key={user.id} className="issues-filter-checkbox">
                      <input
                        type="checkbox"
                        checked={(selectedFilters.assignedTo || []).includes(user.id)}
                        onChange={() => toggleFilter('assignedTo', user.id)}
                      />
                      <span>{user.display_name || user.username}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {tags.length > 0 && (
              <fieldset className="issues-filter-group">
                <legend className="issues-filter-group-title">Tags</legend>
                <div className="issues-filter-options">
                  {tags.map((tag) => (
                    <label key={tag.id} className="issues-filter-checkbox">
                      <input
                        type="checkbox"
                        checked={(selectedFilters.tags || []).includes(tag.id)}
                        onChange={() => toggleFilter('tags', tag.id)}
                      />
                      <span>{tag.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>

          {hasActiveFilters && (
            <button type="button" className="issues-filters-clear-btn" onClick={clearAllFilters}>
              Clear all filters
            </button>
          )}
        </div>
      </details>
    </div>
  )
}
