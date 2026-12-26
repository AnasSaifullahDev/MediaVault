// A finish date on an unfinished legacy entry records its latest activity.
export function calendarRecords(entries, day) {
  return entries.flatMap((entry) => {
    const events = []
    if (entry.startDate === day) events.push('Started')
    if (entry.status === 'Completed' && entry.finishDate === day) events.push('Finished')
    let rows = Array.isArray(entry.progressHistory)
      ? entry.progressHistory.filter((row) => row.date === day) : []
    if (!rows.length) {
      rows = Object.entries(entry.activityDaily?.[day] || {})
        .filter(([, count]) => Number.isFinite(count) && count > 0)
        .map(([unit, count]) => ({ unit, count }))
    }
    const latest = entry.status !== 'Completed' && entry.finishDate === day && entry.currentProgress > 0
    // Prefer the saved range whenever it exists, regardless of status.
    if (latest && !rows.some((row) => Number.isInteger(row.start) && Number.isInteger(row.end))) {
      rows = [{ start: entry.currentProgress, end: entry.currentProgress, count: 1, unit: entry.progressUnit || 'Unit' }]
    }
    return events.length || rows.length ? [{ id: entry.id, title: entry.title, entry, events, rows }] : []
  })
}
