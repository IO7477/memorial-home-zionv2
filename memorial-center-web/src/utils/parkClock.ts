/** The park's clock. Manila keeps UTC+8 all year. */
export const PARK_TIME_ZONE = 'Asia/Manila'

/** The calendar date at the park (YYYY-MM-DD) at a moment, given as a Date or an ISO timestamp. */
export function parkDateOf(moment: Date | string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: PARK_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(moment))
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}
