 // Dates may be exact days, legacy months, or unknown.
export function normalizeHistory(history, fallbackUnit = 'Unit') {
  if (!Array.isArray(history)) return []
  return history.filter((item) => item && Number.isInteger(item.count) && item.count > 0)
    .map((item) => ({
      date: typeof item.date === 'string' && /^\d{4}-\d{2}(-\d{2})?$/.test(item.date) ? item.date : '',
      count: item.count,
      unit: typeof item.unit === 'string' && item.unit ? item.unit : fallbackUnit,
      ...(Number.isInteger(item.start) && item.start > 0 && Number.isInteger(item.end) &&
        item.end >= item.start && item.end - item.start + 1 === item.count && { start: item.start, end: item.end }),
    }))
}

export function historyFor(entry) {
  if (!entry) return []
  const unit = entry.progressUnit || 'Unit'
  if (Array.isArray(entry.progressHistory)) return normalizeHistory(entry.progressHistory, unit)
  const rows = []
  let remaining = entry.currentProgress || 0
  const months = Object.entries(entry.activity || {}).sort(([a], [b]) => a.localeCompare(b))
  for (const [month, units] of months) {
    if (!/^\d{4}-\d{2}$/.test(month) || !units || typeof units !== 'object') continue
    for (const [name, amount] of Object.entries(units)) {
      let left = Math.min(remaining, Math.max(0, Math.floor(Number(amount) || 0)))
      for (const [day, daily] of Object.entries(entry.activityDaily || {}).sort(([a], [b]) => a.localeCompare(b))) {
        if (!day.startsWith(month + '-') || !Number.isFinite(daily?.[name])) continue
        const count = Math.min(left, Math.max(0, Math.floor(daily[name])))
        if (count) { rows.push({ date: day, count, unit: name }); left -= count; remaining -= count }
      }
      if (left) { rows.push({ date: month, count: left, unit: name }); remaining -= left }
    }
  }
  if (remaining > 0) rows.push({ date: '', count: remaining, unit })
  return rows
}

export const historyCount = (rows) => rows.reduce((sum, row) => sum + row.count, 0)

// Assign sequential numbers only where older records have no explicit range.
export function numberedHistory(rows) {
  let next = 1
  return rows.map((row) => {
    const start = row.start ?? next
    const end = row.end ?? start + row.count - 1
    next = Math.max(next, end + 1)
    return { ...row, start, end }
  })
}

export function resizeHistory(history, target, unit, date = '') {
  const rows = numberedHistory(history).map((row) => ({ ...row }))
  let difference = Math.max(0, target || 0) - historyCount(rows)
  while (difference < 0 && rows.length) {
    const last = rows.at(-1)
    const remove = Math.min(last.count, -difference)
    last.count -= remove
    last.end -= remove
    difference += remove
    if (!last.count) rows.pop()
  }
  if (difference > 0) {
    const last = rows.at(-1)
    const start = Math.max(0, ...rows.map((row) => row.end)) + 1
    if (last && last.date === date && last.unit === unit && last.end === start - 1) {
      last.count += difference
      last.end += difference
    } else rows.push({ date, count: difference, unit, start, end: start + difference - 1 })
  }
  return rows
}

export function historyActivity(rows) {
  const activity = {}
  const activityDaily = {}
  for (const { date, count, unit } of rows) {
    if (!date) continue
    const month = date.slice(0, 7)
    activity[month] = { ...activity[month], [unit]: (activity[month]?.[unit] || 0) + count }
    if (date.length === 10) {
      activityDaily[date] = { ...activityDaily[date], [unit]: (activityDaily[date]?.[unit] || 0) + count }
    }
  }
  return { activity, activityDaily }
}

export function historyBounds(rows) {
  const dates = rows.filter((row) => row.date.length === 10).map((row) => row.date).sort()
  return { first: dates[0] || '', last: dates.at(-1) || '' }
}
