// Small helpers shared by the two redesign concepts (concepts/a, concepts/b):
// an embedded photo, the contribution grid maths for the live cards, and a
// fit-or-throw guard. Drawing primitives live in svg.mjs.

import { readFileSync } from 'node:fs'
import { r1 } from './svg.mjs'
import { addDays } from '../live/github.mjs'

const PHOTOS = new URL('../photos/', import.meta.url)

/**
 * Embed a JPEG from photos/ once per document. Returns place(x, y, w, opts),
 * which draws it at width w (height from the photo's aspect ratio), clipped
 * to a rounded rect, and returns { svg, h }. Animate with `cls`: the class
 * goes on a wrapper <g>, never on the element that carries transform=.
 */
export function photo(d, file, natW, natH) {
  const id = d.uid('ph')
  const b64 = readFileSync(new URL(file, PHOTOS)).toString('base64')
  d.def(`<image id="${id}" width="${natW}" height="${natH}" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,${b64}"/>`)
  return (x, y, w, { r = 12, cls, style, stroke, strokeOpacity = 1 } = {}) => {
    const h = (w * natH) / natW
    const cid = d.uid('pc')
    d.def(`<clipPath id="${cid}"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${r}"/></clipPath>`)
    const use = `<use href="#${id}" transform="translate(${r1(x)} ${r1(y)}) scale(${(w / natW).toFixed(4)})"/>`
    const inner = cls || style ? `<g${cls ? ` class="${cls}"` : ''}${style ? ` style="${style}"` : ''}>${use}</g>` : use
    const frame = stroke ? `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${r}" fill="none" stroke="${stroke}" stroke-opacity="${strokeOpacity}"/>` : ''
    return { svg: `<g clip-path="url(#${cid})">${inner}</g>${frame}`, h }
  }
}

/** Throw during the build if something would overflow its box. */
export function fits(label, right, limit) {
  if (right > limit + 0.5) throw new Error(`${label} overflows: ${right.toFixed(1)} > ${limit}`)
}

const dow = (day) => new Date(`${day}T00:00:00Z`).getUTCDay()

/**
 * The last `weeks` whole weeks (Sunday first, as on GitHub) ending with the
 * week that holds data.today, as cells { date, col, row, count, level }.
 * Levels 1–4 are quartiles of the active days in the window (GitHub's way).
 */
export function weekGrid(data, weeks) {
  const today = data.today
  const first = addDays(today, -dow(today) - (weeks - 1) * 7)
  const byDate = new Map(data.series.map((x) => [x.date, x.count]))
  const cells = []
  for (let day = first, i = 0; day <= today; day = addDays(day, 1), i++) cells.push({ date: day, col: Math.floor(i / 7), row: i % 7, count: byDate.get(day) ?? 0 })
  const counts = cells.map((c) => c.count).filter(Boolean).sort((a, b) => a - b)
  const q = [0.25, 0.5, 0.75].map((p) => counts[Math.floor(p * (counts.length - 1))] ?? 1)
  for (const c of cells) c.level = c.count === 0 ? 0 : c.count <= q[0] ? 1 : c.count <= q[1] ? 2 : c.count <= q[2] ? 3 : 4
  return { first, today, weeks, cells, total: cells.reduce((a, c) => a + c.count, 0) }
}

/** Contributions in the 365 days up to and including data.today. */
export function lastYearTotal(data) {
  const from = addDays(data.today, -364)
  return data.series.filter((x) => x.date >= from).reduce((a, x) => a + x.count, 0)
}
