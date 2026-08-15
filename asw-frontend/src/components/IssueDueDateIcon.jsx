import { toDateInputValue } from '../lib/issueDueDateConfig.js'
import './IssueDueDateIcon.css'

function formatDueTitle(dueDate) {
  const raw = toDateInputValue(dueDate)
  if (!raw) return 'Due date'
  const d = new Date(`${raw}T12:00:00`)
  if (Number.isNaN(d.getTime())) return 'Due date'
  return `Due: ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
}

export default function IssueDueDateIcon({ dueDate, dueDateConfig, className = '' }) {
  if (!dueDate) return null

  const color = dueDateConfig?.color ?? '#e8a83a'
  const title = dueDateConfig?.name
    ? `${formatDueTitle(dueDate)} (${dueDateConfig.name})`
    : formatDueTitle(dueDate)

  return (
    <span
      className={`issue-due-icon${className ? ` ${className}` : ''}`}
      style={{ color }}
      title={title}
      aria-label={title}
    >
      <svg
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
    </span>
  )
}
