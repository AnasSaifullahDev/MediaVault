export const ACTIVITY_PERIODS = [
  ['week', 'Week'], ['month', 'Month'], ['three', '3 Months'], ['four', '4 Months'], ['year', 'Year'],
]

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function activityRange(period, now = new Date()) {
  const today = dateKey(now)
  const year = now.getFullYear()
  const month = now.getMonth()
  let start
  if (period === 'week') {
    const monday = new Date(year, month, now.getDate() - (now.getDay() + 6) % 7)
    start = dateKey(monday)
  } else if (period === 'year') {
    start = dateKey(new Date(year, 0, 1))
  } else {
    const months = period === 'three' ? 3 : period === 'four' ? 4 : 1
    start = dateKey(new Date(year, month - months + 1, 1))
  }
  return { start, end: today }
}

export function summarizeActivity(entries, period, now = new Date()) {
  const { start, end } = activityRange(period, now)
  // Partial dates count when their precision identifies a period unambiguously.
  const includesDate = (value) => {
    if (typeof value !== 'string' || !value) return false
    if (value.length >= 10) return value.slice(0, 10) >= start && value.slice(0, 10) <= end
    if (period === 'week') return false
    if (value.length === 7) return value >= start.slice(0, 7) && value <= end.slice(0, 7)
    return period === 'year' && value.length === 4 && value === end.slice(0, 4)
  }
  const totals = new Map()
  for (const entry of entries) {
    const log = period === 'week' ? entry.activityDaily || {} : entry.activity || {}
    for (const [date, units] of Object.entries(log)) {
      const inRange = period === 'week'
        ? date >= start && date <= end
        : date >= start.slice(0, 7) && date <= end.slice(0, 7)
      if (!inRange || !units || typeof units !== 'object') continue
      for (const [unit, count] of Object.entries(units)) {
        if (Number.isFinite(count)) totals.set(unit, (totals.get(unit) || 0) + count)
      }
    }
  }
  return {
    started: entries.filter((entry) => includesDate(entry.startDate)).length,
    finished: entries.filter((entry) => includesDate(entry.finishDate)).length,
    units: [...totals].filter(([, count]) => count > 0).sort((a, b) => b[1] - a[1]),
    start, end,
  }
}

export function dailyActivityDetails(entries, period, now = new Date()) {
  const { start, end } = activityRange(period, now)
  const days = new Map()
  for (const entry of entries) {
    for (const [day, units] of Object.entries(entry.activityDaily || {})) {
      if (day < start || day > end || !units || typeof units !== 'object') continue
      const counts = Object.entries(units).filter(([, count]) => Number.isFinite(count) && count > 0)
      if (!counts.length) continue
      if (!days.has(day)) days.set(day, [])
      days.get(day).push({ id: entry.id, title: entry.title, counts })
    }
  }
  return [...days].sort(([a], [b]) => b.localeCompare(a))
}
