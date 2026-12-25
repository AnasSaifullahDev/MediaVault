import { useState } from 'react'
import { pluralUnit } from './model.js'
import { ACTIVITY_PERIODS, summarizeActivity, dailyActivityDetails } from './activityPeriods.js'
import { useStoredPreference } from './mobilePreferences.js'

export default function ActivitySummary({ entries }) {
  const [period, setPeriod] = useStoredPreference('mediaVaultActivityPeriod', 'month')
  const [showAllDays, setShowAllDays] = useState(false)
  const { started, finished, units, start, end } = summarizeActivity(entries, period)
  const days = dailyActivityDetails(entries, period)
  const largest = units[0]?.[1] || 0
  const displayDate = (value) => new Date(`${value}T12:00:00`).toLocaleDateString(undefined,
    { month: 'short', day: 'numeric', year: 'numeric' })
  return <section className="mv-section">
    <div className="mv-activity-heading">
      <h2>Activity</h2>
      <label className="mv-activity-period">Period
        <select value={period} onChange={(event) => setPeriod(event.target.value)}>
          {ACTIVITY_PERIODS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>
    <p className="mv-activity-range">{displayDate(start)} – {displayDate(end)}</p>
    <div className="mv-panel mv-month">
      <div className="mv-month-tiles">
        <div><span>Started</span><strong>{started}</strong></div>
        <div><span>Finished</span><strong>{finished}</strong></div>
      </div>
      <div className="mv-month-units">
        <p className="mv-month-label">WATCHED &amp; READ</p>
        {units.length === 0 ? <p className="mv-month-empty">No recorded progress for this period.</p>
          : units.map(([unit, count]) => <div key={unit} className="mv-month-row">
            <span className="mv-month-row-name">{pluralUnit(unit)}</span>
            <span className="mv-gauge-bar"><span style={{ width: `${count / largest * 100}%` }} /></span>
            <strong>{count}</strong>
          </div>)}
      </div>
    </div>
    {days.length > 0 && <details className="mv-daily-activity">
      <summary>Daily breakdown</summary>
      {days.slice(0, showAllDays ? days.length : 20).map(([day, records]) => <div key={day} className="mv-daily-group">
        <strong>{displayDate(day)}</strong>
        {records.map(({ id, title, counts }) => <p key={id}>
          {title} · {counts.map(([unit, count]) => `${count} ${pluralUnit(unit, count)}`).join(', ')}
        </p>)}
      </div>)}
      {days.length > 20 && <button type="button" className="mv-button mv-button-secondary"
        onClick={() => setShowAllDays(!showAllDays)}>{showAllDays ? 'Show fewer days' : 'Show all days'}</button>}
    </details>}
    <p className="mv-pie-note">Started and finished use entry dates. {period === 'week'
      ? 'Weekly progress is available for changes recorded after daily tracking was added.'
      : 'Progress uses monthly totals. Multi-month periods include the current calendar month.'}</p>
  </section>
}
