// Dates can be exact days, legacy months, or empty when the date is unknown.
export function normalizeHistory(history, fallbackUnit = 'Unit') {
  if (!Array.isArray(history)) return []
  return history.filter((item) => item && Number.isInteger(item.count) && item.count > 0)
    .map((item) => ({
      date: typeof item.date === 'string' && /^\d{4}-\d{2}(-\d{2})?$/.test(item.date) ? item.date : '',
      count: item.count,
      unit: typeof item.unit === 'string' && item.unit ? item.unit : fallbackUnit,
    }))
}

export function historyFor(entry) {
  if (!entry) return []
  const unit = entry.progressUnit || 'Unit'
  if (Array.isArray(entry.progressHistory)) return normalizeHistory(entry.progressHistory, unit)
  // Preserve known daily and monthly activity when opening an older entry.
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

export function resizeHistory(history, target, unit, date = '') {
  const rows = history.map((row) => ({ ...row }))
  let difference = Math.max(0, target || 0) - historyCount(rows)
  while (difference < 0 && rows.length) {
    const last = rows.at(-1)
    const remove = Math.min(last.count, -difference)
    last.count -= remove
    difference += remove
    if (!last.count) rows.pop()
  }
  if (difference > 0) {
    const last = rows.at(-1)
    if (last && last.date === date && last.unit === unit) last.count += difference
    else rows.push({ date, count: difference, unit })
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
