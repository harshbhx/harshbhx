// Concept B — "Editorial Lite": the static images. Every image is
// transparent: type, rules and the portrait sit straight on GitHub's page.
//
//   b-masthead         full   name, deck, open to work, portrait, the two wins
//   b-head-*           full   section heads (serif, double rule)
//   b-work-<key>       half   featured projects, two per row
//   b-stack-ai/-build  half   the toolbox as set text
//   b-signoff          full   "Write to me." with the email address
//
// Full-width images are drawn at ~0.41× on a phone, so each one carries a
// phone layer (.ph) with larger type; halves are drawn at ~0.83× and need none.

import { createDoc, PHONE_CSS } from '../../lib/svg.mjs'
import { measure } from '../../lib/fonts.mjs'
import { liveDot, runs } from '../../lib/editorial.mjs'
import { photo, fits } from '../../lib/ui.mjs'
import { LAYOUT } from '../../lib/theme.mjs'
import { PROFILE, LINKS, FEATURED, STACK, CTA } from '../../content.mjs'

const FULL = LAYOUT.full // 850
const HALF = LAYOUT.half // 415
const P = 28 // full-width side margin
const PP = 36 // phone-layer side margin
const HP = 6 // halves: text starts just inside the image
const KICK = { font: 'mono-500', size: 11, tracking: 0.14, upper: true }

/** Heavy rule with a hairline under it, as under a newspaper masthead. */
const doubleRule = (d, x1, x2, y, heavy = 1.6) =>
  `<path d="M${x1} ${y}H${x2}" stroke="${d.t.rule}" stroke-width="${heavy}"/><path d="M${x1} ${(y + heavy / 2 + 3.4).toFixed(1)}H${x2}" stroke="${d.t.rule}" stroke-width="${(heavy / 2).toFixed(1)}" opacity=".7"/>`
const hair = (d, x1, x2, y, w = 1) => `<path d="M${x1} ${y}H${x2}" stroke="${d.t.ruleSoft}" stroke-width="${w}"/>`

/** Thin accent underline beneath a phrase (the lighter cousin of a highlighter). */
const underline = (d, x, y, w, thick = 2) => `<rect class="swipe" x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${thick}" fill="${d.t.accent}"/>`
const SWIPE_CSS = '@keyframes swipe{from{transform:scaleX(0)}to{transform:scaleX(1)}}.swipe{transform-box:fill-box;transform-origin:left center;animation:swipe .8s .5s cubic-bezier(.3,.7,.2,1) both}'

const WINS = FEATURED.filter((f) => ['gold', 'silver'].includes(f.award.tier))

// ───────────────────────────── masthead ─────────────────────────────

const MAST_H = 440

function renderMasthead(theme) {
  const d = createDoc({ width: FULL, height: MAST_H, theme, title: `${PROFILE.name} — ${PROFILE.role}`, desc: MAST_ALT })
  d.css(PHONE_CSS)
  d.css(SWIPE_CSS)
  const t = d.t
  const R = FULL - P
  const place = photo(d, 'plate.jpg', 360, 450)
  const [hlLead, hlTail] = PROFILE.deck.split(PROFILE.deckHighlight)
  const dateline = `${PROFILE.city}, India · ${PROFILE.timezone}`

  // desktop
  const dt = []
  dt.push(d.text(PROFILE.handle, { x: P - 1, y: 40, font: 'serif-400i', size: 28, fill: t.fg }))
  dt.push(d.text(dateline, { x: R, y: 38, ...KICK, fill: t.muted, anchor: 'end' }))
  dt.push(doubleRule(d, P, R, 54))

  const PW = 184
  const PX = R - PW
  const PY = 84
  const plate = place(PX, PY, PW, { r: 3, stroke: t.rule, strokeOpacity: 0.2, cls: 'fade-in' })
  dt.push(plate.svg)
  const colR = PX - 36

  dt.push(d.text(`${PROFILE.role} · ${PROFILE.study}, ${PROFILE.university}`, { x: P, y: 100, ...KICK, fill: t.accent }))
  dt.push(d.text(PROFILE.name, { x: P - 3, y: 180, font: 'serif-400', size: 84, fill: t.fg, cls: 'fade-up' }))
  fits('masthead name', P + d.measure(PROFILE.name, { font: 'serif-400', size: 84 }), colR)
  const DF = { font: 'serif-400i', size: 27 }
  dt.push(d.text(`${hlLead}${PROFILE.deckHighlight} —`, { x: P, y: 226, ...DF, fill: t.fg }))
  const lw = d.measure(hlLead, DF)
  dt.push(underline(d, P + lw, 232, d.measure(PROFILE.deckHighlight, DF)))
  dt.push(d.text(hlTail.replace(/^\s*—\s*/, ''), { x: P, y: 260, ...DF, fill: t.fg }))
  fits('masthead deck', P + d.measure(`${hlLead}${PROFILE.deckHighlight} —`, DF), colR)

  dt.push(liveDot(d, P + 5, 299, 4, t.green, { loop: true }))
  const open = runs(
    d,
    [
      { text: PROFILE.openTo.headline, font: 'sans-600', fill: t.fg, after: 8 },
      { text: '·', fill: t.faint, after: 8 },
      { text: `${PROFILE.openTo.detail}`, fill: t.fg2 },
    ],
    { x: P + 18, y: 304, size: 15 },
  )
  fits('masthead open to work', open.x, colR)
  dt.push(open.svg)
  const types = PROFILE.openTo.types.join(' / ') + ` · ${PROFILE.openTo.note}`
  dt.push(d.text(types, { x: P + 18, y: 328, ...KICK, size: 10.5, fill: t.muted }))
  fits('masthead types', P + 18 + d.measure(types, { ...KICK, size: 10.5 }), colR)

  // the wins, as a ruled strip under the page
  const SY = 358
  dt.push(hair(d, P, R, SY))
  const cols = [
    ...WINS.map((w) => ({ big: w.award.short, line: w.award.event, small: w.name })),
    { big: PROFILE.companyRole, line: `${PROFILE.company} · ${LINKS.website.value}`, small: `since ${PROFILE.founded}` },
  ]
  const CW = (R - P) / cols.length
  cols.forEach((c, i) => {
    const x = P + i * CW + (i ? 18 : 0)
    if (i) dt.push(`<path d="M${(P + i * CW).toFixed(1)} ${SY + 16}V${SY + 66}" stroke="${t.ruleSoft}"/>`)
    dt.push(d.text(c.big, { x, y: SY + 32, font: 'serif-400i', size: 23, fill: t.accent }))
    dt.push(d.text(c.line, { x, y: SY + 54, font: 'sans-400', size: 13, fill: t.fg2 }))
    dt.push(d.text(c.small, { x, y: SY + 74, ...KICK, size: 10.5, fill: t.muted }))
    fits(`masthead strip ${i}`, x + d.measure(c.line, { font: 'sans-400', size: 13 }), P + (i + 1) * CW - 10)
  })
  fits('masthead height', SY + 74 + 8, MAST_H)
  d.add(`<g class="dt">${dt.join('')}</g>`)

  // phone: every size ≥ 26 units (≈ 10.6 px on a 358 px column)
  const ph = []
  const PR = FULL - PP
  ph.push(d.text(PROFILE.handle, { x: PP - 1, y: 54, font: 'serif-400i', size: 50, fill: t.fg }))
  ph.push(d.text(`${PROFILE.city} · ${PROFILE.timezone.split(' ')[0]}`, { x: PR, y: 50, font: 'mono-500', size: 27, tracking: 0.06, upper: true, fill: t.muted, anchor: 'end' }))
  ph.push(doubleRule(d, PP, PR, 76, 3))
  const ppw = 132
  ph.push(place(PP, 104, ppw, { r: 4, stroke: t.rule, strokeOpacity: 0.2 }).svg)
  const RX = PP + ppw + 30
  const [first, last] = PROFILE.name.split(' ')
  ph.push(d.text(first, { x: RX - 4, y: 176, font: 'serif-400', size: 88, fill: t.fg }))
  ph.push(d.text(last, { x: RX - 4, y: 254, font: 'serif-400', size: 88, fill: t.fg }))
  fits('phone name', RX + d.measure(last, { font: 'serif-400', size: 88 }), PR)
  const pDeck = `${hlLead}${PROFILE.deckHighlight}`
  ph.push(d.text(pDeck, { x: PP, y: 322, font: 'serif-400i', size: 44, fill: t.fg }))
  ph.push(underline(d, PP + d.measure(hlLead, { font: 'serif-400i', size: 44 }), 330, d.measure(PROFILE.deckHighlight, { font: 'serif-400i', size: 44 }), 3))
  fits('phone deck', PP + d.measure(pDeck, { font: 'serif-400i', size: 44 }), PR)
  ph.push(liveDot(d, PP + 8, 365, 8, t.green))
  ph.push(d.text(PROFILE.openTo.headline, { x: PP + 30, y: 376, font: 'sans-600', size: 31, fill: t.fg }))
  const pw = WINS.map((w) => `${w.award.short.replace(' place', '')} · ${w.name}`).join('   ')
  ph.push(d.text(pw, { x: PP, y: 422, font: 'mono-500', size: 27, tracking: 0.04, upper: true, fill: t.accent }))
  fits('phone wins', PP + d.measure(pw, { font: 'mono-500', size: 27, tracking: 0.04, upper: true }), PR)
  d.add(`<g class="ph">${ph.join('')}</g>`)
  return d.end()
}

const MAST_ALT = [
  `${PROFILE.name} — ${PROFILE.role}, ${PROFILE.study} at ${PROFILE.university}, ${PROFILE.location}.`,
  PROFILE.deck,
  `${PROFILE.openTo.headline}: ${PROFILE.openTo.types.join(', ').toLowerCase()} · ${PROFILE.openTo.note}.`,
  ...WINS.map((w) => `${w.award.short}, ${w.award.event}: ${w.name}.`),
  `${PROFILE.companyRole}, ${PROFILE.company} (${LINKS.website.value}), since ${PROFILE.founded}.`,
].join(' ')

// ───────────────────────────── section heads ─────────────────────────────

const HEAD_H = 84
export const HEADS = [
  { name: 'b-head-work', title: 'Selected work', note: 'wins and live products first; the rest below' },
  { name: 'b-head-stack', title: 'Toolbox & numbers', note: 'what I ship with, and GitHub, refreshed daily' },
]

function renderHead(h) {
  return (theme) => {
    const d = createDoc({ width: FULL, height: HEAD_H, theme, title: h.title, desc: `${h.title} — ${h.note}` })
    d.css(PHONE_CSS)
    const t = d.t
    const R = FULL - P
    const dt = [
      d.text(h.title, { x: P - 2, y: 54, font: 'serif-400', size: 44, fill: t.fg }),
      d.text(h.note, { x: R, y: 52, font: 'serif-400i', size: 17, fill: t.muted, anchor: 'end' }),
      doubleRule(d, P, R, 70),
    ]
    fits(`${h.name} note`, P + d.measure(h.title, { font: 'serif-400', size: 44 }) + 24 + d.measure(h.note, { font: 'serif-400i', size: 17 }), R)
    d.add(`<g class="dt">${dt.join('')}</g>`)
    d.add(`<g class="ph">${d.text(h.title, { x: PP - 3, y: 58, font: 'serif-400', size: 66, fill: t.fg })}${doubleRule(d, PP, FULL - PP, 72, 3)}</g>`)
    return d.end()
  }
}

// ───────────────────────────── selected work ─────────────────────────────

const WORK_H = 304

function proof(d, f, y, R) {
  const t = d.t
  const p = f.proof
  if (p.kind === 'steps') {
    const segs = p.items.flatMap((s, i) => [...(i ? [{ text: '→', font: 'sans-400', fill: t.accent, after: 9, upper: false, tracking: 0 }] : []), { text: s, after: 9 }])
    const r = runs(d, segs, { x: HP, y: y + 14, ...KICK, fill: t.fg2 })
    fits(`${f.key} steps`, r.x, R)
    return r.svg
  }
  if (p.kind === 'metrics') {
    const colW = (R - HP) / p.items.length
    return p.items
      .map((m, i) => {
        const x = HP + i * colW
        const r = runs(
          d,
          [
            { text: `${m.before.toFixed(1)}%`, font: 'sans-400', fill: t.muted, after: 7 },
            { text: '→', font: 'sans-400', fill: t.accent, after: 7 },
            { text: `${m.after.toFixed(1)}%`, font: 'serif-400', size: 26, fill: t.fg },
          ],
          { x, y: y + 34, size: 15 },
        )
        fits(`${f.key} metric ${i}`, r.x, x + colW - 8)
        return d.text(m.label, { x, y: y + 6, ...KICK, size: 10.5, fill: t.muted }) + r.svg
      })
      .join('')
  }
  const vf = { font: 'serif-400', size: 34 }
  const vx = HP + d.measure(p.value, vf) + 12
  fits(`${f.key} figure`, vx + d.measure(p.label, { font: 'sans-400', size: 13.5 }), R)
  return d.text(p.value, { x: HP - 1, y: y + 30, ...vf, fill: t.fg }) + d.text(p.label, { x: vx, y: y + 28, font: 'sans-400', size: 13.5, fill: t.muted })
}

function renderWork(f, i) {
  return (theme) => {
    const d = createDoc({ width: HALF, height: WORK_H, theme, title: `${f.name} — ${f.tag}`, desc: workAlt(f) })
    d.css(SWIPE_CSS)
    const t = d.t
    const R = HALF - HP
    d.add(`<path d="M${HP} 1.5H${R}" stroke="${t.rule}" stroke-width="1.6"/>`)
    d.add(runs(d, [{ text: String(i + 1).padStart(2, '0'), fill: t.accent, after: 10 }, { text: f.tag, fill: t.muted }], { x: HP, y: 30, ...KICK }).svg)
    d.add(d.text(f.name, { x: HP - 2, y: 78, font: 'serif-400', size: 44, fill: t.fg }))
    let status
    if (f.award.tier === 'live') {
      d.add(liveDot(d, HP + 4, 101, 3.6, t.green))
      status = runs(d, [{ text: 'Live', font: 'sans-600', fill: t.green, after: 7 }, { text: `· ${f.award.event}`, fill: t.muted }], { x: HP + 15, y: 106, size: 13.5 })
    } else if (f.award.tier === 'built') {
      status = runs(d, [{ text: 'Built for', font: 'sans-600', fill: t.fg2, after: 5 }, { text: f.award.event, fill: t.muted }], { x: HP, y: 106, size: 13.5 })
    } else {
      status = runs(d, [{ text: f.award.short, font: 'sans-600', fill: t.accent, after: 7 }, { text: `· ${f.award.event}`, fill: t.muted }], { x: HP, y: 106, size: 13.5 })
    }
    fits(`${f.key} status`, status.x, R)
    d.add(status.svg)
    const para = d.paragraph(f.line, { x: HP, y: 144, width: R - HP, font: 'serif-400i', size: 21, lineHeight: 27, fill: t.fg2, maxLines: 3 })
    d.add(para.svg)
    d.add(proof(d, f, 214, R))
    d.add(`<path d="M${HP} 262H${R}" stroke="${t.ruleSoft}"/>`)
    const link = `${f.link.label} ↗`
    const LF = { font: 'sans-500', size: 13.5 }
    d.add(d.text(link, { x: HP, y: 288, ...LF, fill: t.accent }))
    const lw = d.measure(link, LF)
    const SF = { font: 'mono-400', size: 10.5, tracking: 0.06, upper: true }
    let items = [...f.stack]
    while (items.length > 1 && d.measure(items.join(' · '), SF) > R - HP - lw - 20) items = items.slice(0, -1)
    d.add(d.text(items.join(' · '), { x: R, y: 287, ...SF, fill: t.muted, anchor: 'end' }))
    fits(`${f.key} footer`, HP + lw + 14 + d.measure(items.join(' · '), SF), R)
    return d.end()
  }
}

function workAlt(f) {
  const proofText =
    f.proof.kind === 'steps'
      ? `How it works: ${f.proof.items.join(' → ')}.`
      : f.proof.kind === 'metrics'
        ? `Measured on exams the adapters never saw: ${f.proof.items.map((m) => `${m.label} ${m.before.toFixed(1)}% → ${m.after.toFixed(1)}%`).join('; ')}.`
        : `${f.proof.value} ${f.proof.label}.`
  const status = f.award.tier === 'live' ? `Live, by ${f.award.event}.` : f.award.tier === 'built' ? `Built for ${f.award.event}.` : `${f.award.short}, ${f.award.event}.`
  return `${f.name} — ${f.tag}. ${status} ${f.line} ${proofText} Stack: ${f.stack.join(', ')}. Opens ${f.link.label}.`
}

// ───────────────────────────── toolbox ─────────────────────────────

const LIST_F = { font: 'sans-400', size: 14.5 }
const LIST_LH = 23

/** Greedy line breaking with the real font metrics (no document needed). */
function wrapItems(items, width) {
  const lines = []
  let cur = ''
  for (const it of items) {
    const next = cur ? `${cur} · ${it}` : it
    if (cur && measure(LIST_F.font, next, LIST_F.size) > width) {
      lines.push(`${cur} ·`)
      cur = it
    } else cur = next
  }
  if (cur) lines.push(cur)
  return lines
}

function stackLayout(groups) {
  const width = HALF - 2 * HP
  let y = 96
  const out = []
  for (const g of groups) {
    const lines = wrapItems(g.items.map(([, l]) => l), width)
    out.push({ g, y, lines })
    y += 24 + lines.length * LIST_LH + 20
  }
  return { groups: out, bottom: y - 20 }
}

const STACK_SPLIT = [
  { name: 'b-stack-ai', title: 'AI & data', groups: STACK.filter((g) => ['AI', 'Data'].includes(g.group)) },
  { name: 'b-stack-build', title: 'Build & ship', groups: STACK.filter((g) => ['Build', 'Run'].includes(g.group)) },
].map((s) => ({ ...s, layout: stackLayout(s.groups) }))
const STACK_H = Math.ceil(Math.max(...STACK_SPLIT.map((s) => s.layout.bottom)) + 18)

function renderStack(s) {
  return (theme) => {
    const d = createDoc({ width: HALF, height: STACK_H, theme, title: `Toolbox — ${s.title}`, desc: `Toolbox, ${s.title}: ${s.groups.map((g) => `${g.group} (${g.note}): ${g.items.map(([, l]) => l).join(', ')}`).join('. ')}.` })
    const t = d.t
    const R = HALF - HP
    d.add(`<path d="M${HP} 1.5H${R}" stroke="${t.rule}" stroke-width="1.6"/>`)
    d.add(d.text(s.title, { x: HP - 2, y: 54, font: 'serif-400', size: 34, fill: t.fg }))
    for (const { g, y, lines } of s.layout.groups) {
      d.add(runs(d, [{ text: g.group, fill: t.accent, after: 9 }, { text: g.note, fill: t.muted }], { x: HP, y, ...KICK, size: 10.5 }).svg)
      lines.forEach((ln, i) => d.add(d.text(ln, { x: HP, y: y + 26 + i * LIST_LH, ...LIST_F, fill: t.fg2 })))
    }
    return d.end()
  }
}

// ───────────────────────────── sign-off ─────────────────────────────

const SIGN_H = 222

function renderSignoff(theme) {
  const d = createDoc({ width: FULL, height: SIGN_H, theme, title: `${CTA.title} ${PROFILE.email}`, desc: SIGN_ALT })
  d.css(PHONE_CSS)
  d.css(SWIPE_CSS)
  const t = d.t
  const R = FULL - P
  const dt = []
  dt.push(doubleRule(d, P, R, 16))
  dt.push(d.text(CTA.kicker, { x: P, y: 58, ...KICK, fill: t.accent }))
  dt.push(d.text(CTA.title, { x: P - 3, y: 116, font: 'serif-400i', size: 64, fill: t.fg }))
  const body = d.paragraph(CTA.body, { x: P, y: 150, width: 470, font: 'sans-400', size: 14.5, lineHeight: 22, fill: t.fg2, maxLines: 3 })
  fits('sign-off height', 150 + (body.lines - 1) * 22 + 8, SIGN_H)
  dt.push(body.svg)
  const EF = { font: 'sans-600', size: 22 }
  const em = `${PROFILE.email} ↗`
  const ew = d.measure(em, EF)
  dt.push(d.text(em, { x: R, y: 110, ...EF, fill: t.fg, anchor: 'end' }))
  dt.push(underline(d, R - ew, 118, ew, 2))
  dt.push(d.text(CTA.signoff, { x: R, y: 160, font: 'serif-400i', size: 24, fill: t.muted, anchor: 'end' }))
  fits('sign-off body', P + 470, R - ew - 20)
  d.add(`<g class="dt">${dt.join('')}</g>`)

  const ph = []
  const PR = FULL - PP
  ph.push(doubleRule(d, PP, PR, 16, 3))
  ph.push(d.text(CTA.title, { x: PP - 4, y: 116, font: 'serif-400i', size: 92, fill: t.fg }))
  const pem = `${PROFILE.email} ↗`
  const pf = { font: 'sans-600', size: 40 }
  ph.push(d.text(pem, { x: PP, y: 178, ...pf, fill: t.fg }))
  ph.push(underline(d, PP, 190, d.measure(pem, pf), 3))
  fits('phone sign-off email', PP + d.measure(pem, pf), PR)
  d.add(`<g class="ph">${ph.join('')}</g>`)
  return d.end()
}

const SIGN_ALT = `${CTA.kicker} ${CTA.title} ${CTA.body} Email ${PROFILE.email}. ${CTA.signoff}`

// ───────────────────────────── registry ─────────────────────────────

export const COMPONENTS = [
  { name: 'b-masthead', width: FULL, height: MAST_H, alt: MAST_ALT, href: LINKS.website.href, render: renderMasthead },
  ...HEADS.map((h) => ({ name: h.name, width: FULL, height: HEAD_H, alt: `${h.title} — ${h.note}`, render: renderHead(h) })),
  ...FEATURED.map((f, i) => ({ name: `b-work-${f.key}`, width: HALF, height: WORK_H, alt: workAlt(f), href: f.link.href, render: renderWork(f, i) })),
  ...STACK_SPLIT.map((s) => ({ name: s.name, width: HALF, height: STACK_H, alt: `Toolbox, ${s.title}: ${s.groups.flatMap((g) => g.items.map(([, l]) => l)).join(', ')}`, render: renderStack(s) })),
  { name: 'b-signoff', width: FULL, height: SIGN_H, alt: SIGN_ALT, href: LINKS.hire.href, render: renderSignoff },
]
