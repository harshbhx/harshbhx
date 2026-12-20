// Concept B — "Editorial Lite": the two daily images, rendered in CI from the
// GitHub API by live.mjs and published to the `output` branch.
//
//   b-numbers    half   four figures set in the serif: contributions in the
//                       last year, commits, pull requests, longest streak
//   b-languages  half   languages by code size as ruled bars
//
// Layout must never throw on plausible live data (CI would keep yesterday's
// images): long names are truncated, numbers shrink to fit.

import { createDoc } from '../../lib/svg.mjs'
import { LAYOUT } from '../../lib/theme.mjs'
import { lastYearTotal } from '../../lib/ui.mjs'
import { int, plural, fmtDay, fmtShare, fit, sizeToFit, istStamp } from '../../live/kit.mjs'

const W = LAYOUT.half // 415
const H = 300
const P = 20 // same side margin as concepts/b/components.mjs
const R = W - P
const KICK = { font: 'mono-500', size: 10.5, tracking: 0.14, upper: true }

function head(d, title, right) {
  const t = d.t
  return (
    `<path d="M${P} 1.5H${R}" stroke="${t.rule}" stroke-width="1.6"/>` +
    d.text(title, { x: P - 2, y: 54, font: 'serif-400', size: 34, fill: t.fg }) +
    d.text(right, { x: R, y: 52, ...KICK, fill: t.muted, anchor: 'end' })
  )
}

export function numbersAlt(data) {
  const ly = data.lastYear
  return (
    `GitHub in numbers for @${data.login}, updated ${istStamp(data.fetchedAt)}: ${plural(lastYearTotal(data), 'contribution')} in the last year; ` +
    `over the last 12 months ${plural(ly.commits, 'commit')} and ${plural(ly.pullRequests, 'pull request')}; longest streak ${plural(data.streak.longest.days, 'day')}.`
  )
}

function renderNumbers(theme, data) {
  const d = createDoc({ width: W, height: H, theme, title: `GitHub in numbers — @${data.login}`, desc: numbersAlt(data) })
  const t = d.t
  d.add(head(d, 'In numbers', `updated ${fmtDay(data.today, false)}`))
  const ly = data.lastYear
  const cells = [
    [int(lastYearTotal(data)), 'contributions', 'in the last year'],
    [int(ly.commits), 'commits', 'last 12 months'],
    [int(ly.pullRequests), 'pull requests', 'last 12 months'],
    [int(data.streak.longest.days), 'days', 'longest streak'],
  ]
  const CW = (R - P) / 2
  cells.forEach(([value, unit, note], i) => {
    const x = P + (i % 2) * CW + (i % 2 ? 18 : 0)
    const y = 120 + Math.floor(i / 2) * 118
    const size = sizeToFit(d, value, { font: 'serif-400', size: 58, max: CW - 30, min: 34 })
    d.add(d.text(value, { x: x - 2, y, font: 'serif-400', size, fill: t.fg, cls: 'fade-up', style: `animation-delay:${(0.1 + i * 0.07).toFixed(2)}s` }))
    d.add(d.text(unit, { x, y: y + 24, font: 'sans-500', size: 14, fill: t.fg2 }))
    d.add(d.text(note, { x, y: y + 44, ...KICK, fill: t.muted }))
  })
  d.add(`<path d="M${(P + CW).toFixed(1)} 84V${H - 14}" stroke="${t.ruleSoft}"/><path d="M${P} 184H${R}" stroke="${t.ruleSoft}"/>`)
  return d.end()
}

export function languagesAlt(data) {
  const list = data.languages.map((l) => `${l.name} ${fmtShare(l.share)}`).join(', ')
  return `Languages across @${data.login}'s ${data.publicOnly ? 'public ' : ''}repositories by code size, as measured by GitHub Linguist: ${list}.`
}

function renderLanguages(theme, data) {
  const d = createDoc({ width: W, height: H, theme, title: `Languages — @${data.login}`, desc: languagesAlt(data) })
  d.css('@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}.grow{transform-box:fill-box;transform-origin:left center;animation:grow .9s cubic-bezier(.3,.7,.2,1) both}')
  const t = d.t
  d.add(head(d, 'Languages', 'by code size'))
  const langs = data.languages.slice(0, 7)
  const top = Math.max(...langs.map((l) => l.share))
  const NAME_W = 132
  const SF = { font: 'mono-500', size: 12 }
  const barX = P + NAME_W
  const barMax = R - barX - 64
  const ROW0 = 98
  const ROW = 27
  langs.forEach((l, i) => {
    const y = ROW0 + i * ROW
    const label = l.other ? `Other (${l.count})` : l.name
    d.add(d.text(fit(d, label, { font: 'sans-400', size: 14, max: NAME_W - 12 }), { x: P, y, font: 'sans-400', size: 14, fill: l.other ? t.muted : t.fg2 }))
    const w = Math.max(2, (l.share / top) * barMax)
    const fill = i === 0 ? t.accent : l.other ? t.faint : t.bar
    d.add(`<rect class="grow" style="animation-delay:${(0.1 + i * 0.06).toFixed(2)}s" x="${barX}" y="${y - 8}" width="${w.toFixed(1)}" height="6" fill="${fill}"${i && !l.other ? ' fill-opacity=".55"' : ''}/>`)
    d.add(d.text(fmtShare(l.share), { x: R, y, ...SF, fill: i === 0 ? t.fg : t.fg2, anchor: 'end' }))
  })
  const n = data.languages.reduce((a, l) => a + (l.other ? l.count : 1), 0)
  const scope = data.publicOnly ? 'public repositories' : 'my repositories'
  d.add(`<path d="M${P} 268H${R}" stroke="${t.ruleSoft}"/>`)
  d.add(d.text(`${plural(n, 'language')} across ${scope} · GitHub Linguist`, { x: P, y: 290, font: 'serif-400i', size: 15, fill: t.muted }))
  return d.end()
}

/** The images live.mjs renders for this concept; `readmeAlt` is the README's alt text, true whatever the data. */
export const LIVE = [
  {
    name: 'b-numbers',
    width: W,
    height: H,
    alt: numbersAlt,
    readmeAlt: 'My GitHub in numbers: contributions in the last year, commits, pull requests and longest streak, refreshed daily',
    render: renderNumbers,
  },
  {
    name: 'b-languages',
    width: W,
    height: H,
    alt: languagesAlt,
    readmeAlt: 'Languages across my repositories by code size, as measured by GitHub Linguist, refreshed daily',
    render: renderLanguages,
  },
]
