const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

function toDate(value) {
  // Date-only strings ("2026-08-12") must be parsed as local midnight,
  // not UTC midnight, to avoid off-by-one day shifts.
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00`)
  }
  return new Date(value)
}

// "12 Aug 2026"
export function formatDate(value) {
  if (!value) return '—'
  const d = toDate(value)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

// "12 Aug 2026, 3:45 PM"
export function formatDateTime(value) {
  if (!value) return '—'
  const d = toDate(value)
  if (Number.isNaN(d.getTime())) return '—'
  let h = d.getHours()
  const m = String(d.getMinutes()).padStart(2, '0')
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${formatDate(value)}, ${h}:${m} ${ampm}`
}

// Whole days from today until the due date (negative = overdue)
export function daysRemaining(dueDate) {
  if (!dueDate) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const due = toDate(dueDate)
  return Math.round((due - today) / 86400000)
}

// "UGX 50,000"
export function formatAmount(value) {
  if (value === null || value === undefined || value === '') return '—'
  return `UGX ${Number(value).toLocaleString('en-UG')}`
}
