/** Parse YYYY-MM-DD com a data local (sense desplaçament UTC). */
function parseLocalDateOnly(dateStr) {
  const match = String(dateStr).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const date = new Date(y, m - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null
  return date
}

function todayLocal() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

/** Dies entre avui i la due date (com `(due_date - today).days` a Django). */
export function diffDaysFromToday(dueDateStr) {
  const due = parseLocalDateOnly(dueDateStr)
  if (!due) return null
  const today = todayLocal()
  return Math.round((due.getTime() - today.getTime()) / 86400000)
}

function isNullBeforeAfter(config) {
  return config.before_after == null || config.before_after === ''
}

/**
 * Mateixa lògica que `Issue.get_due_date_config()` al backend Django.
 */
export function computeDueDateConfig(dueDateStr, configs = []) {
  if (!dueDateStr || !Array.isArray(configs) || configs.length === 0) return null

  const diff = diffDaysFromToday(dueDateStr)
  if (diff === null) return null

  const absDiff = Math.abs(diff)
  let config = null

  if (diff > 0) {
    const matches = configs
      .filter(
        (c) =>
          c.before_after === 'before' &&
          c.days_to_due_date != null &&
          Number(c.days_to_due_date) >= diff,
      )
      .sort((a, b) => Number(a.days_to_due_date) - Number(b.days_to_due_date))
    config = matches[0] ?? null
  } else {
    const matches = configs
      .filter(
        (c) =>
          c.before_after === 'after' &&
          c.days_to_due_date != null &&
          Number(c.days_to_due_date) <= absDiff,
      )
      .sort((a, b) => Number(b.days_to_due_date) - Number(a.days_to_due_date))
    config = matches[0] ?? null
  }

  if (!config && diff <= 0) {
    config =
      configs.find((c) => Number(c.days_to_due_date) === 0 && isNullBeforeAfter(c)) ?? null
  }

  if (!config) {
    config =
      configs.find((c) => c.days_to_due_date == null && isNullBeforeAfter(c)) ?? null
  }

  return config
}

export function toDateInputValue(value) {
  if (!value) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return String(value)
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
