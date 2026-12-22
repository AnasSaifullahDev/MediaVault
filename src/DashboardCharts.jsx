import { useEffect, useMemo, useState } from 'react'
import { GAUGE_SEGMENTS, STATUSES, countBy } from './model.js'
const PIE_COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef']
const PIE_OTHER_COLOR = '#6f6880'

function pieSlicePath(cx, cy, r, start, end) {
  const x1 = cx + r * Math.sin(start)
  const y1 = cy - r * Math.cos(start)
  const x2 = cx + r * Math.sin(end)
  const y2 = cy - r * Math.cos(end)
  const largeArc = end - start > Math.PI ? 1 : 0
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`
}

// Builds pie slices from [name, count] pairs.
// fixedOrder: names that always keep the same color (e.g. statuses).
// Without fixedOrder, the biggest 7 get colors and the rest fold into one slice.
function buildSlices(counts, fixedOrder, extraGray, colorFor) {
  let slices
  if (fixedOrder) {
    slices = fixedOrder
      .map((name, index) => ({
        name,
        count: counts.get(name) || 0,
        color: colorFor?.[name] || PIE_COLORS[index % PIE_COLORS.length],
      }))
      .filter((slice) => slice.count > 0)
  } else {
    const sorted = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    slices = sorted.slice(0, PIE_COLORS.length)
      .map(([name, count], index) => ({ name, count, color: PIE_COLORS[index] }))
    const restCount = sorted.slice(PIE_COLORS.length).reduce((sum, [, count]) => sum + count, 0)
    if (restCount > 0) slices.push({ name: 'All others', count: restCount, color: PIE_OTHER_COLOR })
  }
  if (extraGray && extraGray.count > 0) slices.push({ ...extraGray, color: PIE_OTHER_COLOR })
  return slices
}

function PieChart({ title, slices, emptyText, note }) {
  const [active, setActive] = useState(null)
  const total = slices.reduce((sum, slice) => sum + slice.count, 0)
  const percent = (count) => Math.round((count / total) * 100)

  const shapes = slices.reduce((list, slice) => {
    const start = list.length ? list[list.length - 1].end : 0
    return [...list, { ...slice, start, end: start + (slice.count / total) * Math.PI * 2 }]
  }, [])

  return (
    <section className="mv-chart">
      <h2>{title}</h2>
      {total === 0 ? (
        <p className="mv-empty">{emptyText}</p>
      ) : (
        <div className="mv-panel mv-pie-layout">
          <svg className="mv-pie" viewBox="0 0 200 200" role="img"
            aria-label={`${title} chart: ${slices.map((slice) => `${slice.name} ${slice.count}`).join(', ')}`}>
            {shapes.map((slice) => {
              const props = {
                fill: slice.color,
                stroke: 'var(--mv-surface, #171421)',
                strokeWidth: 2,
                opacity: active && active !== slice.name ? 0.35 : 1,
                onMouseEnter: () => setActive(slice.name),
                onMouseLeave: () => setActive(null),
              }
              const label = <title>{`${slice.name}: ${slice.count} (${percent(slice.count)}%)`}</title>
              return shapes.length === 1
                ? <circle key={slice.name} cx="100" cy="100" r="96" {...props}>{label}</circle>
                : <path key={slice.name} d={pieSlicePath(100, 100, 96, slice.start, slice.end)} {...props}>{label}</path>
            })}
          </svg>
          <ul className="mv-pie-legend">
            {slices.map((slice) => (
              <li key={slice.name} className={active === slice.name ? 'active' : ''}
                onMouseEnter={() => setActive(slice.name)} onMouseLeave={() => setActive(null)}>
                <span className="mv-pie-swatch" style={{ background: slice.color }} />
                <span className="mv-pie-name">{slice.name}</span>
                <span className="mv-pie-value">{slice.count} · {percent(slice.count)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {note && <p className="mv-pie-note">{note}</p>}
    </section>
  )
}

// Rating meter (gauge), left to right from worst to best rating.
// Rating meter, styled like a speedometer: red -> amber -> yellow -> green,
// left to right from worst to best verdict, with a pointed needle.
const GAUGE_CX = 160
const GAUGE_CY = 150
// The arc dips a little below the centre line on both sides (210° in total).
const GAUGE_START = -Math.PI / 12
const GAUGE_SWEEP = Math.PI + Math.PI / 6
const GAUGE_GAP = 0.018
// Each verdict band is drawn as 2 blocks, like the reference picture.
const GAUGE_BLOCKS = 2

// theta 0 = far left, PI = far right, going over the top.
function gaugePoint(r, theta) {
  return [GAUGE_CX - r * Math.cos(theta), GAUGE_CY - r * Math.sin(theta)]
}

function gaugeBandPath(inner, outer, from, to) {
  const [x1, y1] = gaugePoint(outer, from)
  const [x2, y2] = gaugePoint(outer, to)
  const [x3, y3] = gaugePoint(inner, to)
  const [x4, y4] = gaugePoint(inner, from)
  const large = to - from > Math.PI ? 1 : 0
  return `M ${x1} ${y1} A ${outer} ${outer} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 ${large} 0 ${x4} ${y4} Z`
}

function gaugeArcPath(r, from, to) {
  const [x1, y1] = gaugePoint(r, from)
  const [x2, y2] = gaugePoint(r, to)
  const large = to - from > Math.PI ? 1 : 0
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`
}

// Rotation (degrees) for a needle drawn pointing straight up.
function gaugeNeedleDegrees(theta) {
  return (theta * 180) / Math.PI - 90
}

function GaugeFace({ cx, cy, happy }) {
  return (
    <g className="mv-gauge-face" transform={`translate(${cx} ${cy})`}>
      <circle r="17" />
      {happy ? (
        <>
          <path d="M -9 -4 Q -6 -8 -3 -4" />
          <path d="M 3 -4 Q 6 -8 9 -4" />
          <path d="M -9 3 Q 0 15 9 3 Z" />
        </>
      ) : (
        <>
          <path d="M -9 -7 L -4 -4 L -9 -1" />
          <path d="M 9 -7 L 4 -4 L 9 -1" />
          <path d="M -8 10 Q 0 1 8 10 Z" />
        </>
      )}
    </g>
  )
}

function RatingGauge({ counts, unrated, vibeTags }) {
  const rated = GAUGE_SEGMENTS.reduce((sum, segment) => sum + (counts.get(segment.rating) || 0), 0)
  // Score: Not For Me = 1 ... Masterpiece = 4
  const average = rated > 0
    ? GAUGE_SEGMENTS.reduce((sum, segment, index) =>
      sum + (index + 1) * (counts.get(segment.rating) || 0), 0) / rated
    : null
  const step = GAUGE_SWEEP / GAUGE_SEGMENTS.length
  // 1.0 points at the middle of the first band, 4.0 at the middle of the last.
  const targetDegrees = average === null
    ? null
    : gaugeNeedleDegrees(GAUGE_START + step * (average - 0.5))
  const averageSegment = average === null ? null : GAUGE_SEGMENTS[Math.round(average) - 1]

  // Needle animation: it starts at the far left and sweeps to the average.
  // Later changes move it smoothly from where it is (CSS transition).
  const [shownDegrees, setShownDegrees] = useState(gaugeNeedleDegrees(GAUGE_START))
  useEffect(() => {
    if (targetDegrees === null) return undefined
    const frame = requestAnimationFrame(() => setShownDegrees(targetDegrees))
    return () => cancelAnimationFrame(frame)
  }, [targetDegrees])

  const blockStep = step / GAUGE_BLOCKS

  return (
    <section className="mv-chart mv-chart-wide">
      <h2>Ratings</h2>
      <div className="mv-panel mv-gauge-panel">
        <div className="mv-gauge-main">
        <svg className="mv-gauge" viewBox="0 0 320 222" role="img"
          aria-label={average === null
            ? 'Rating meter: no rated entries yet'
            : `Rating meter: average ${average.toFixed(1)} out of 4, ${averageSegment.rating}`}>
          <path d={gaugeArcPath(150, GAUGE_START - 0.32, GAUGE_START + GAUGE_SWEEP + 0.32)} className="mv-gauge-guide" />
          {GAUGE_SEGMENTS.map((segment, index) => {
            const count = counts.get(segment.rating) || 0
            return (
              <g key={segment.rating}>
                <title>{`${segment.rating}: ${count}`}</title>
                {Array.from({ length: GAUGE_BLOCKS }, (_, block) => {
                  const from = GAUGE_START + index * step + block * blockStep + GAUGE_GAP
                  const to = GAUGE_START + index * step + (block + 1) * blockStep - GAUGE_GAP
                  return <path key={block} d={gaugeBandPath(96, 140, from, to)} fill={segment.color} />
                })}
              </g>
            )
          })}
          <path d={gaugeArcPath(74, GAUGE_START + 0.12, GAUGE_START + GAUGE_SWEEP - 0.12)} className="mv-gauge-inner" />
          <GaugeFace cx={GAUGE_CX - 92} cy={GAUGE_CY + 52} happy={false} />
          <GaugeFace cx={GAUGE_CX + 92} cy={GAUGE_CY + 52} happy />
          {targetDegrees !== null && (
            <g className="mv-gauge-needle" style={{ transform: `rotate(${shownDegrees}deg)` }}>
              <polygon points={`${GAUGE_CX - 7},${GAUGE_CY} ${GAUGE_CX},${GAUGE_CY - 112} ${GAUGE_CX + 7},${GAUGE_CY}`} />
              <circle cx={GAUGE_CX} cy={GAUGE_CY} r="13" />
              <circle className="mv-gauge-hub-hole" cx={GAUGE_CX} cy={GAUGE_CY} r="5" />
            </g>
          )}
        </svg>
        <p className="mv-gauge-title">— AVERAGE RATING —</p>
        <p className="mv-gauge-value">
          {average === null
            ? 'No rated entries yet'
            : <><strong style={{ color: averageSegment.color }}>{averageSegment.rating}</strong> · {average.toFixed(1)} / 4</>}
        </p>
        </div>
        <div className="mv-gauge-side">
        <div className="mv-gauge-breakdown">
          {[...GAUGE_SEGMENTS].reverse().map((segment) => {
            const count = counts.get(segment.rating) || 0
            const share = rated > 0 ? Math.round((count / rated) * 100) : 0
            return (
              <div key={segment.rating} className="mv-gauge-row">
                <span className="mv-pie-swatch" style={{ background: segment.color }} />
                <span className="mv-gauge-row-name">{segment.rating}</span>
                <span className="mv-gauge-bar">
                  <span style={{ width: `${share}%`, background: segment.color }} />
                </span>
                <span className="mv-gauge-row-value" style={{ color: segment.color }}>
                  {share}% <small>({count})</small>
                </span>
              </div>
            )
          })}
        </div>
        <p className="mv-gauge-total">
          <strong>{rated}</strong> rated {rated === 1 ? 'entry' : 'entries'}
          {unrated > 0 && <> · {unrated} unrated</>}
        </p>
        {vibeTags.length > 0 && (
          <div className="mv-vibe">
            <p className="mv-vibe-title">VIBE TAGS</p>
            <div className="mv-vibe-tags">
              {vibeTags.map((tag) => (
                <span key={`${tag.kind}-${tag.name}`} className={`mv-vibe-tag mv-vibe-${tag.kind}`}
                  title={tag.kind === 'theme' ? 'Theme' : 'Genre'}>{tag.name} <b>{tag.percent}%</b></span>
              ))}
            </div>
            <p className="mv-vibe-legend">Light tags are genres, dark tags are themes.</p>
          </div>
        )}
        </div>
      </div>
    </section>
  )
}

// Same hues as the status badges on the cards (.status-* in index.css),
// a little stronger so the slices stand out on the dark panel.
const STATUS_CHART_COLORS = {
  Planned: '#4f86f7',
  'In Progress': '#9b6cf5',
  'On Hold': '#e0a530',
  Dropped: '#e8546e',
  Completed: '#2fbf7f',
}

function DashboardCharts({ entries }) {
  const charts = useMemo(() => {
    const typeCounts = countBy(entries, (entry) => [entry.type])
    const statusCounts = countBy(entries, (entry) => [entry.status])
    const ratingCounts = countBy(entries, (entry) => (entry.rating ? [entry.rating] : []))
    const genreCounts = countBy(entries, (entry) => (Array.isArray(entry.genre) ? entry.genre : []))
    const unrated = entries.filter((entry) => !entry.rating).length
    const untagged = entries.filter((entry) => !Array.isArray(entry.genre) || entry.genre.length === 0).length
    return {
      type: buildSlices(typeCounts),
      status: buildSlices(statusCounts, STATUSES, null, STATUS_CHART_COLORS),
      ratingCounts,
      unrated,
      vibeTags: (() => {
        // 5 tags in total: the top 3 genres + top 2 themes among rated entries,
        // as % of rated entries. If one side has fewer, the other fills the gap.
        const ratedEntries = entries.filter((entry) => entry.rating)
        if (ratedEntries.length === 0) return []
        const top = (field, kind) => [...countBy(ratedEntries, (entry) => (Array.isArray(entry[field]) ? entry[field] : []))]
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .map(([name, count]) => ({ name, kind, count, percent: Math.round((count / ratedEntries.length) * 100) }))
        const genres = top('genre', 'genre')
        const themes = top('themes', 'theme')
        const themeCount = Math.min(themes.length, Math.max(2, 5 - genres.length))
        const genreCount = Math.min(genres.length, 5 - themeCount)
        return [...genres.slice(0, genreCount), ...themes.slice(0, Math.min(themes.length, 5 - genreCount))]
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      })(),
      genre: buildSlices(genreCounts),
      untagged,
      theme: buildSlices(countBy(entries, (entry) => (Array.isArray(entry.themes) ? entry.themes : []))),
      noTheme: entries.filter((entry) => !Array.isArray(entry.themes) || entry.themes.length === 0).length,
    }
  }, [entries])

  return (
    <div className="mv-section mv-chart-grid">
      <PieChart title="Types" slices={charts.type} emptyText="No entries yet." />
      <PieChart title="Status" slices={charts.status} emptyText="No entries yet." />
      <PieChart title="Genres" slices={charts.genre}
        emptyText="Add genres to your entries to see the genre chart."
        note={`An entry with more than one genre is counted in each of its genres.${charts.untagged > 0
          ? ` ${charts.untagged} ${charts.untagged === 1 ? 'entry has' : 'entries have'} no genre.`
          : ''}`} />
      <PieChart title="Themes" slices={charts.theme}
        emptyText="Add themes to your entries to see the theme chart."
        note={`An entry with more than one theme is counted in each of its themes.${charts.noTheme > 0
          ? ` ${charts.noTheme} ${charts.noTheme === 1 ? 'entry has' : 'entries have'} no theme.`
          : ''}`} />
      {/* Rating comes last, across the full width, so the 2-per-row charts never leave one alone. */}
      <RatingGauge counts={charts.ratingCounts} unrated={charts.unrated} vibeTags={charts.vibeTags} />
    </div>
  )
}


export { DashboardCharts }
