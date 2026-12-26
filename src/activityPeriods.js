export const ACTIVITY_PERIODS = [
  ['today', 'Today'], ['week', 'Week'], ['month', 'Month'], ['three', '3 Months'], ['four', '4 Months'], ['year', 'Year'],
]

export function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function activityRange(period, now = new Date()) {
  const today = dateKey(now)
  const year = now.getFullYear()
  const month = now.getMonth()
  const day = now.getDate()
  let start = today
  if (period === 'week') start = dateKey(new Date(year, month, day - 6))
  else if (period !== 'today') {
    const months = { month: 1, three: 3, four: 4, year: 12 }[period] || 1
    const target = new Date(year, month - months, 1)
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
    start = dateKey(new Date(target.getFullYear(), target.getMonth(), Math.min(day, lastDay)))
  }
  return { start, end: today }
}

export function summarizeActivity(entries, period, now = new Date()) {
  const { start, end } = activityRange(period, now)
  const includesDate = (value) => {
    if (typeof value !== 'string' || !value) return false
    if (value.length === 10) return value >= start && value <= end
    // Partial dates count only when the entire recorded interval is in range.
    if (value.length === 7) {
      const [year, month] = value.split('-').map(Number)
      return value + '-01' >= start && dateKey(new Date(year, month, 0)) <= end
    }
    return value.length === 4 && value + '-01-01' >= start && value + '-12-31' <= end
  }
  const totals = new Map()
  let unallocated = false
  for (const entry of entries) {
    const daily = entry.activityDaily || {}
    const monthly = entry.activity || {}
    for (const [day, units] of Object.entries(daily)) {
      if (day < start || day > end || !units || typeof units !== 'object') continue
      for (const [unit, count] of Object.entries(units)) {
        if (Number.isFinite(count) && count > 0) totals.set(unit, (totals.get(unit) || 0) + count)
      }
    }
    for (const [month, units] of Object.entries(monthly)) {
      if (month < start.slice(0, 7) || month > end.slice(0, 7) || !units || typeof units !== 'object') continue
      const [year, number] = month.split('-').map(Number)
      const last = dateKey(new Date(year, number, 0))
      for (const [unit, count] of Object.entries(units)) {
        if (!Number.isFinite(count) || count <= 0) continue
        const dated = Object.entries(daily).reduce((sum, [day, values]) =>
          day.startsWith(month + '-') ? sum + (Number(values?.[unit]) || 0) : sum, 0)
        const remainder = Math.max(0, count - dated)
        if (!remainder) continue
        if (month + '-01' >= start && (last <= end || month === end.slice(0, 7))) {
          totals.set(unit, (totals.get(unit) || 0) + remainder)
        } else unallocated = true
      }
    }
  }
  return {
    started: entries.filter((entry) => includesDate(entry.startDate)).length,
    finished: entries.filter((entry) => entry.status === 'Completed' && includesDate(entry.finishDate)).length,
    units: [...totals].filter(([, count]) => count > 0).sort((a, b) => b[1] - a[1]),
    start, end, unallocated,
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
