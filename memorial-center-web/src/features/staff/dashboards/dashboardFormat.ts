export function formatPhpCompact(amount: number): string {
  if (amount >= 1_000_000) {
    return `₱ ${(amount / 1_000_000).toFixed(2)}M`
  }
  return `₱ ${Math.round(amount).toLocaleString('en-PH')}`
}

export function formatShortDate(isoOrDate: string): string {
  const date = new Date(isoOrDate)
  if (Number.isNaN(date.getTime())) return isoOrDate
  return date.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatTodayLabel(): string {
  return new Date().toLocaleDateString('en-PH', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function getFirstName(fullName: string | undefined): string {
  if (!fullName) return 'Team'
  return fullName.trim().split(/\s+/)[0] || fullName
}

/** "2026-12-20" → "Dec 20, 2026", read as a calendar date so no time zone shifts the day. */
export function formatCalendarDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return isoDate
  return new Date(y, m - 1, d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
}
