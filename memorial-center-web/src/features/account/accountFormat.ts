export function formatPhp(amount: number): string {
  const hasDecimals = Math.abs(amount % 1) > 0.001
  return `₱ ${amount.toLocaleString('en-PH', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`
}

export function formatDateLong(dateStr: string): string {
  const date = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`)
  if (Number.isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('en-PH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatMonthYear(dateStr: string): string {
  const date = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`)
  if (Number.isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('en-PH', {
    month: 'short',
    year: 'numeric',
  })
}

/** "Dec 27": for dates in the coming weeks, where the year is obvious. */
export function formatDayMonth(dateStr: string): string {
  const date = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`)
  if (Number.isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
}

/** "Maria Clara Santos" → "Maria"; "Liza Mendoza, Sales" → "Liza". */
export function firstNameOf(fullName: string): string {
  return fullName.trim().split(/[\s,]+/)[0] || fullName
}

/** "Maria Clara Santos" → "MS" */
export function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : ''
  return `${first}${last}`.toUpperCase() || '?'
}
