/**
 * Demo dates are written relative to "today", so the prototype never looks stale.
 * The seed data was authored around 22 Oct 2026; every mock date is stored as an offset from that day.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** Fixed for the session so values don't shift while the app is open. */
export const TODAY = startOfDay(new Date())

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

/** "11 Dec", "Fri 11 Dec", "11 Dec 2026". */
export function fmtDay(d: Date, opts: { weekday?: boolean; year?: boolean } = {}) {
  const core = `${d.getDate()} ${MONTHS[d.getMonth()]}`
  return `${opts.weekday ? `${WEEKDAYS[d.getDay()]} ` : ''}${core}${opts.year ? ` ${d.getFullYear()}` : ''}`
}

/** Relative demo date: rd(-3) is three days before today. */
export const rd = (offsetDays: number, opts: { weekday?: boolean; year?: boolean } = {}) =>
  fmtDay(addDays(TODAY, offsetDays), opts)

/** "December 2026". */
export const monthLabel = (d: Date = TODAY) => `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`

/** Short month axis ending at the current month: ['Mar ’26', …, 'Dec ’26']. */
export function monthAxis(count: number, end: Date = TODAY) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(end.getFullYear(), end.getMonth() - (count - 1 - i), 1)
    return `${MONTHS[d.getMonth()]} ’${String(d.getFullYear()).slice(2)}`
  })
}

/** "1 Dec – 11 Dec 2026" (month to date). */
export const monthToDate = (d: Date = TODAY) =>
  `1 ${MONTHS[d.getMonth()]} – ${fmtDay(d, { year: true })}`

export const quarterLabel = (d: Date = TODAY) => `Q${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}`

/** Human "synced x ago" from a timestamp. */
export function agoLabel(ts: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ts) / 1000))
  if (s < 45) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  return `${h} h ago`
}

/** ISO-8601 week number (1–53). */
export function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  return Math.ceil(((t.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
}

/** Week labels around today: weekAxis(-7, 16) → ['W43', …, 'W6'] with the current week 8th. */
export const weekAxis = (fromWeeks: number, count: number) =>
  Array.from({ length: count }, (_, i) => `W${isoWeek(addDays(TODAY, (fromWeeks + i) * 7))}`)

/** Plain month names ending at the current month: ['Jul', …, 'Dec']. */
export const monthNames = (count: number, end: Date = TODAY) =>
  Array.from({ length: count }, (_, i) => MONTHS[new Date(end.getFullYear(), end.getMonth() - (count - 1 - i), 1).getMonth()])
