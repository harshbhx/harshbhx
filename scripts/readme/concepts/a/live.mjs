// Concept A — "Console": the two daily images, rendered in CI from the
// GitHub API by live.mjs and published to the `output` branch.
//
//   a-activity   half   contributions in the last year, a 28-week heatmap,
//                       commits / pull requests / longest streak
//   a-languages  half   languages by code size: one stacked bar + legend
//
// Layout must never throw on plausible live data (CI would keep yesterday's
// images): long names are truncated, numbers shrink to fit.

import { createDoc } from '../../lib/svg.mjs'
import { LAYOUT } from '../../lib/theme.mjs'
import { weekGrid, lastYearTotal } from '../../lib/ui.mjs'
import { int, plural, fmtDay, fmtShare, fit, sizeToFit, istStamp } from '../../live/kit.mjs'

const W = LAYOUT.half // 415
const H = 300
const P = 24
const R = W - P
const MONO = { font: 'mono-500', size: 10.5, tracking: 0.12, upper: true }

function head(d, title, right) {
  const t = d.t
  return d.text(title, { x: P, y: 46, font: 'sans-600', size: 18, tracking: -0.01, fill: t.fg }) + d.text(right, { x: R, y: 45, ...MONO, fill: t.muted, anchor: 'end' })
}

// ───────────────────────────── activity ─────────────────────────────

const WEEKS = 28
const PITCH = 13
const CELL = 10

export function activityAlt(data) {
  const ly = data.lastYear
  return (
    `GitHub activity for @${data.login}, updated ${istStamp(data.fetchedAt)}: ${plural(lastYearTotal(data), 'contribution')} in the last year, ` +
    `shown as a heatmap of the last ${WEEKS} weeks. Last 12 months: ${plural(ly.commits, 'commit')}, ${plural(ly.pullRequests, 'pull request')}. ` +
    `Longest streak: ${plural(data.streak.longest.days, 'day')}.`
  )
}

function renderActivity(theme, data) {
  const d = createDoc({ width: W, height: H, theme, title: `GitHub activity — @${data.login}`, desc: activityAlt(data) })
  d.css('.cell{animation:fade-in .5s ease both}')
  const t = d.t
  d.add(d.card({}))
  d.add(head(d, 'GitHub activity', `updated ${fmtDay(data.today, false)}`))

  const total = int(lastYearTotal(data))
  const size = sizeToFit(d, total, { font: 'sans-600', size: 40, max: 150, min: 26 })
  d.add(d.text(total, { x: P - 1, y: 104, font: 'sans-600', size, tracking: -0.02, fill: t.fg }))
  const tx = P + d.measure(total, { font: 'sans-600', size, tracking: -0.02 }) + 12
  d.add(d.text('contributions', { x: tx, y: 88, font: 'sans-500', size: 14, fill: t.fg2 }))
  d.add(d.text('in the last year', { x: tx, y: 105, font: 'sans-400', size: 13.5, fill: t.muted }))

  const g = weekGrid(data, WEEKS)
  const gx = P
  const gy = 126
  const cells = g.cells
    .map((c) => `<rect x="${gx + c.col * PITCH}" y="${gy + c.row * PITCH}" width="${CELL}" height="${CELL}" rx="2.5" fill="${t.heat[c.level]}"${c.level === 0 ? ` stroke="${t.border}" stroke-width=".6"` : ''}/>`)
    .join('')
  d.add(`<g class="cell" style="animation-delay:.15s">${cells}</g>`)
  // today, ringed
  const last = g.cells[g.cells.length - 1]
  d.add(`<rect x="${gx + last.col * PITCH - 1.5}" y="${gy + last.row * PITCH - 1.5}" width="${CELL + 3}" height="${CELL + 3}" rx="3.5" fill="none" stroke="${t.fg2}" stroke-width="1"/>`)

  const ly = data.lastYear
  const stats = [
    ['Commits', int(ly.commits)],
    ['Pull requests', int(ly.pullRequests)],
    ['Longest streak', plural(data.streak.longest.days, 'day')],
  ]
  const colW = (R - P) / stats.length
  d.add(`<path d="M${P} 236H${R}" stroke="${t.ruleSoft}"/>`)
  stats.forEach(([label, value], i) => {
    const x = P + i * colW
    d.add(d.text(label, { x, y: 258, ...MONO, fill: t.muted }))
    const vs = sizeToFit(d, value, { font: 'sans-600', size: 19, max: colW - 10, min: 13 })
    d.add(d.text(value, { x, y: 283, font: 'sans-600', size: vs, fill: t.fg }))
  })
  return d.end()
}

// ───────────────────────────── languages ─────────────────────────────

export function languagesAlt(data) {
  const list = data.languages.map((l) => `${l.name} ${fmtShare(l.share)}`).join(', ')
  return `Languages across @${data.login}'s ${data.publicOnly ? 'public ' : ''}repositories by code size, as measured by GitHub Linguist: ${list}.`
}

function renderLanguages(theme, data) {
  const d = createDoc({ width: W, height: H, theme, title: `Languages — @${data.login}`, desc: languagesAlt(data) })
  d.css('.seg{animation:fade-in .6s ease both}')
  const t = d.t
  d.add(d.card({}))
  d.add(head(d, 'Languages', 'by code size'))

  const langs = data.languages.slice(0, 8)
  const colour = (l) => (l.other || !l.color ? t.other : l.color)
  // stacked bar; every segment at least 3 units wide so small languages show
  const BY = 72
  const BH = 10
  const span = R - P - (langs.length - 1) * 2
  const min = 3
  const raw = langs.map((l) => Math.max(min, l.share * span))
  const k = span / raw.reduce((a, b) => a + b, 0)
  let x = P
  const cid = d.uid('bar')
  d.def(`<clipPath id="${cid}"><rect x="${P}" y="${BY}" width="${R - P}" height="${BH}" rx="5"/></clipPath>`)
  const segs = langs.map((l, i) => {
    const w = raw[i] * k
    const s = `<rect x="${x.toFixed(1)}" y="${BY}" width="${w.toFixed(1)}" height="${BH}" fill="${colour(l)}"/>`
    x += w + 2
    return s
  })
  d.add(`<g class="seg" clip-path="url(#${cid})">${segs.join('')}</g>`)

  // legend: two columns of up to four rows
  const colW = (R - P) / 2
  const ROW0 = 118
  const ROW = 34
  langs.slice(0, 8).forEach((l, i) => {
    const col = Math.floor(i / 4)
    const row = i % 4
    const lx = P + col * (colW + 0)
    const ly = ROW0 + row * ROW
    const share = fmtShare(l.share)
    const SF = { font: 'mono-500', size: 12 }
    const sw = d.measure(share, SF)
    const right = lx + colW - (col === 0 ? 18 : 0)
    const label = l.other ? `Other (${l.count})` : l.name
    d.add(`<circle cx="${lx + 5}" cy="${ly - 4.5}" r="4.5" fill="${colour(l)}"/>`)
    d.add(d.text(fit(d, label, { font: 'sans-500', size: 14, max: right - sw - 12 - (lx + 18) }), { x: lx + 18, y: ly, font: 'sans-500', size: 14, fill: l.other ? t.muted : t.fg2 }))
    d.add(d.text(share, { x: right, y: ly, ...SF, fill: t.fg, anchor: 'end' }))
  })
  if (langs.length > 4) d.add(`<path d="M${P + colW - 6} ${ROW0 - 18}V${ROW0 + 3 * ROW + 6}" stroke="${t.ruleSoft}"/>`)

  d.add(`<path d="M${P} 252H${R}" stroke="${t.ruleSoft}"/>`)
  const n = data.languages.reduce((a, l) => a + (l.other ? l.count : 1), 0)
  const note = `${plural(n, 'language')}${data.publicOnly ? ' in public repositories' : ''} · measured by GitHub Linguist`
  d.add(d.text(fit(d, note, { font: 'sans-400', size: 12.5, max: R - P }), { x: P, y: 278, font: 'sans-400', size: 12.5, fill: t.muted }))
  return d.end()
}

/** The images live.mjs renders for this concept; `readmeAlt` is the README's alt text, true whatever the data. */
export const LIVE = [
  {
    name: 'a-activity',
    width: W,
    height: H,
    alt: activityAlt,
    readmeAlt: 'My GitHub activity: contributions in the last year, a heatmap of recent weeks, commits, pull requests and longest streak, refreshed daily',
    render: renderActivity,
  },
  {
    name: 'a-languages',
    width: W,
    height: H,
    alt: languagesAlt,
    readmeAlt: 'Languages across my repositories by code size, as measured by GitHub Linguist, refreshed daily',
    render: renderLanguages,
  },
]
