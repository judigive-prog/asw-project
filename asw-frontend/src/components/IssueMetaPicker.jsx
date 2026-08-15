import { useRef } from 'react'
import './IssueMetaPicker.css'

export default function IssueMetaPicker({
  current,
  options = [],
  disabled = false,
  onSelect,
}) {
  const detailsRef = useRef(null)

  function closeMenu() {
    if (detailsRef.current) detailsRef.current.open = false
  }

  function handleSelect(id) {
    if (disabled) return
    closeMenu()
    onSelect(id)
  }

  const currentId = current?.id ?? null

  return (
    <details ref={detailsRef} className="issue-meta-picker" disabled={disabled}>
      <summary className="issue-meta-picker-current">
        {current?.color ? (
          <span className="issue-meta-dot" style={{ backgroundColor: current.color }} aria-hidden />
        ) : null}
        <span>{current?.name ?? 'None'}</span>
      </summary>
      <div className="issue-meta-picker-menu" role="listbox">
        <button
          type="button"
          role="option"
          className={`issue-meta-picker-option${currentId == null ? ' issue-meta-picker-option-active' : ''}`}
          disabled={disabled}
          onClick={() => handleSelect(null)}
        >
          None
        </button>
        {options.map((item) => (
          <button
            key={item.id}
            type="button"
            role="option"
            className={`issue-meta-picker-option${currentId === item.id ? ' issue-meta-picker-option-active' : ''}`}
            disabled={disabled}
            onClick={() => handleSelect(item.id)}
          >
            <span className="issue-meta-dot" style={{ backgroundColor: item.color }} aria-hidden />
            {item.name}
          </button>
        ))}
      </div>
    </details>
  )
}
