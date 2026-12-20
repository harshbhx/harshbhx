// Concept A — "Console": the static images.
//
//   a-hero            full   name, pitch, open to work, three proof tiles
//   a-link-*          small  one button per contact link
//   a-label-*         full   section labels (transparent)
//   a-work-<key>      half   featured project cards, two per row
//   a-stack-ai/-build half   the toolbox as logo chips
//   a-footer          full   open-to-work call to action
//
// Full-width images are drawn at ~0.41× on a phone, so each one carries a
// phone layer (.ph) with larger type; halves are drawn at ~0.83× and need none.

import { createDoc, PHONE_CSS } from '../../lib/svg.mjs'
import { measure } from '../../lib/fonts.mjs'
import { photo, fits, liveDot, runs } from '../../lib/ui.mjs'
import { LAYOUT } from '../../lib/theme.mjs'
import { PROFILE, LINKS, FEATURED, STACK, CTA, HIRE } from '../../content.mjs'

const FULL = LAYOUT.full // 850
const HALF = LAYOUT.half // 415
const P = 28 // full-width side margin
const PP = 36 // phone-layer side margin
const HP = 24 // half-card padding
const MONO = { font: 'mono-500', size: 11, tracking: 0.12, upper: true }

const tierColor = (t, tier) => ({ gold: t.gold, silver: t.silver, live: t.green, built: t.muted }[tier] ?? t.muted)
const tierSoft = (t, tier) => ({ gold: t.goldSoft, silver: t.silverSoft, live: t.greenSoft, built: 'none' }[tier] ?? 'none')

/** Rounded pill drawn by hand; padding, icon and dot scale with the type size. Returns { svg, w }. */
function badge(d, label, { x, y, h = 24, fg, bg = 'none', border, icon, dot = false, anchor = 'start', size = 10.5 }) {
  const k = size / 10.5
  const f = { font: 'mono-500', size, tracking: 0.12, upper: true }
  const tw = d.measure(label, f)
  const pad = 10 * k
  const lead = icon ? 19 * k : dot ? 15 * k : 0
  const w = pad + lead + tw + pad
  const x0 = anchor === 'end' ? x - w : x
  const cy = y + h / 2
  const parts = [`<rect x="${x0.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="${h / 2}" fill="${bg}"${border ? ` stroke="${border}"` : ''}/>`]
  if (icon) parts.push(d.icon(icon, { x: x0 + pad, y: cy - 6.5 * k, size: 13 * k, color: fg, stroke: 2.2 }))
  if (dot) parts.push(liveDot(d, x0 + pad + 3.5 * k, cy, 3.5 * k, fg))
  parts.push(d.text(label, { x: x0 + pad + lead, y: cy + size * 0.36, ...f, fill: fg }))
  return { svg: parts.join(''), w }
}

// ───────────────────────────── hero ─────────────────────────────

const HERO_H = 384
const TILES = [
  { tier: 'gold', icon: 'trophy', kicker: '1st place', title: FEATURED[0].name, sub: FEATURED[0].award.event },
  { tier: 'silver', icon: 'medal', kicker: '2nd place', title: FEATURED[1].name, sub: FEATURED[1].award.event },
  { tier: 'co', icon: 'building-2', kicker: PROFILE.companyRole, title: PROFILE.company, sub: `${LINKS.website.value} · since ${PROFILE.founded}` },
]

function renderHero(theme) {
  const d = createDoc({ width: FULL, height: HERO_H, theme, title: `${PROFILE.name} — ${PROFILE.role}`, desc: HERO_ALT })
  d.css(PHONE_CSS)
  d.css('.tile{animation:fade-up .7s cubic-bezier(.2,.7,.2,1) both}')
  const t = d.t
  const R = FULL - P
  d.add(d.card({ pattern: { kind: 'dots', step: 18, fade: { cx: FULL, cy: 0, r: 460 } } }))
  const place = photo(d, 'avatar.jpg', 320, 320)
  const tileColor = (x) => (x.tier === 'co' ? t.blue : tierColor(t, x.tier))
  const [hlLead, hlTail] = PROFILE.deck.split(PROFILE.deckHighlight)

  // desktop
  const dt = []
  const AV = 148
  dt.push(place(P, P, AV, { r: 18, stroke: t.border, cls: 'fade-in' }).svg)
  const X = P + AV + 28
  const kicker = `${PROFILE.role} · ${PROFILE.university} · ${PROFILE.city}, India`
  dt.push(d.text(kicker, { x: X, y: 50, ...MONO, fill: t.muted }))
  const open = badge(d, 'Open to work', { x: R, y: 33, anchor: 'end', fg: t.green, bg: t.greenSoft, dot: true, size: 11 })
  fits('hero kicker vs badge', X + d.measure(kicker, MONO) + 16, R - open.w)
  dt.push(open.svg)
  dt.push(d.text(PROFILE.name, { x: X - 2, y: 106, font: 'sans-600', size: 50, tracking: -0.02, fill: t.fg, cls: 'fade-up' }))
  const pitch = runs(d, [{ text: hlLead }, { text: PROFILE.deckHighlight, font: 'sans-600', fill: t.fg }, { text: hlTail }], { x: X, y: 144, size: 18.5, fill: t.fg2 })
  fits('hero pitch', pitch.x, R)
  dt.push(pitch.svg)
  const terms = runs(
    d,
    [
      { text: PROFILE.openTo.types.join(' · '), fill: t.fg2, after: 10 },
      { text: '/', fill: t.faint, after: 10 },
      { text: PROFILE.openTo.note, fill: t.muted },
    ],
    { x: X, y: 178, ...MONO },
  )
  fits('hero terms', terms.x, R)
  dt.push(terms.svg)

  const TY = 222
  const TH = 128
  const GAP = 12
  const TW = (R - P - 2 * GAP) / 3
  TILES.forEach((x, i) => {
    const tx = P + i * (TW + GAP)
    const c = tileColor(x)
    const g = [
      `<rect x="${tx.toFixed(1)}" y="${TY}" width="${TW.toFixed(1)}" height="${TH}" rx="12" fill="${t.inset}" stroke="${t.border}"/>`,
      d.icon(x.icon, { x: tx + 18, y: TY + 19, size: 15, color: c, stroke: 2.1 }),
      d.text(x.kicker, { x: tx + 42, y: TY + 31, ...MONO, fill: c }),
      d.text(x.title, { x: tx + 18, y: TY + 76, font: 'sans-600', size: 24, tracking: -0.01, fill: t.fg }),
      d.text(x.sub, { x: tx + 18, y: TY + 102, font: 'sans-400', size: 13.5, fill: t.muted }),
    ]
    fits(`hero tile ${i} sub`, tx + 18 + d.measure(x.sub, { font: 'sans-400', size: 13.5 }), tx + TW - 14)
    dt.push(`<g class="tile" style="animation-delay:${(0.15 + i * 0.08).toFixed(2)}s">${g.join('')}</g>`)
  })
  fits('hero height', TY + TH + 20, HERO_H)
  d.add(`<g class="dt">${dt.join('')}</g>`)

  // phone: every size ≥ 26 units (≈ 10.6 px on a 358 px column)
  const ph = []
  const PR = FULL - PP
  const PAV = 132
  ph.push(place(PP, 32, PAV, { r: 22, stroke: t.border }).svg)
  const PX = PP + PAV + 28
  const [first, last] = PROFILE.name.split(' ')
  ph.push(d.text(first, { x: PX - 2, y: 88, font: 'sans-600', size: 60, tracking: -0.02, fill: t.fg }))
  ph.push(d.text(last, { x: PX - 2, y: 150, font: 'sans-600', size: 60, tracking: -0.02, fill: t.fg }))
  fits('phone name', PX + d.measure(last, { font: 'sans-600', size: 60, tracking: -0.02 }), PR)
  const pOpen = badge(d, 'Open to work', { x: PR, y: 46, h: 44, anchor: 'end', fg: t.green, bg: t.greenSoft, dot: true, size: 26 })
  fits('phone name vs badge', PX + d.measure(first, { font: 'sans-600', size: 60 }) + 20, PR - pOpen.w)
  ph.push(pOpen.svg)
  ph.push(d.text(`${hlLead}${PROFILE.deckHighlight} —`, { x: PP, y: 214, font: 'sans-400', size: 31, fill: t.fg }))
  ph.push(d.text(hlTail.replace(/^\s*—\s*/, ''), { x: PP, y: 254, font: 'sans-400', size: 31, fill: t.fg2 }))
  fits('phone pitch', PP + d.measure(`${hlLead}${PROFILE.deckHighlight} —`, { font: 'sans-400', size: 31 }), PR)
  const PTY = 282
  const PTW = (PR - PP - 2 * 12) / 3
  TILES.forEach((x, i) => {
    const tx = PP + i * (PTW + 12)
    const c = tileColor(x)
    ph.push(`<rect x="${tx.toFixed(1)}" y="${PTY}" width="${PTW.toFixed(1)}" height="88" rx="16" fill="${t.inset}" stroke="${t.border}"/>`)
    ph.push(d.text(x.kicker, { x: tx + 16, y: PTY + 36, font: 'mono-500', size: 26, tracking: 0.04, upper: true, fill: c }))
    const tsz = 29
    ph.push(d.text(x.title, { x: tx + 16, y: PTY + 72, font: 'sans-600', size: tsz, fill: t.fg }))
    fits(`phone tile ${i}`, tx + 16 + Math.max(d.measure(x.title, { font: 'sans-600', size: tsz }), d.measure(x.kicker, { font: 'mono-500', size: 26, tracking: 0.04, upper: true })), tx + PTW - 10)
  })
  d.add(`<g class="ph">${ph.join('')}</g>`)
  return d.end()
}

const HERO_ALT = [
  `${PROFILE.name} — ${PROFILE.role}, Computer Science at ${PROFILE.university}, ${PROFILE.location}.`,
  PROFILE.deck,
  `${PROFILE.openTo.headline}: ${PROFILE.openTo.types.join(', ').toLowerCase()} · ${PROFILE.openTo.note}.`,
  `1st place: ${FEATURED[0].name}, ${FEATURED[0].award.event}. 2nd place: ${FEATURED[1].name}, ${FEATURED[1].award.event}.`,
  `${PROFILE.companyRole}, ${PROFILE.company} (${LINKS.website.value}), since ${PROFILE.founded}.`,
].join(' ')

// ───────────────────────────── link buttons ─────────────────────────────

const LINK_H = 40
const LINK_F = { font: 'sans-600', size: 14 }
const BUTTONS = [
  { name: 'a-link-email', label: 'Email me', icon: 'lucide:mail', href: LINKS.hire.href, primary: true, alt: `Email me: ${PROFILE.email}` },
  { name: 'a-link-linkedin', label: 'LinkedIn', icon: 'linkedin', href: LINKS.linkedin.href, alt: `LinkedIn: ${LINKS.linkedin.value}` },
  { name: 'a-link-site', label: LINKS.website.value, icon: 'lucide:globe', href: LINKS.website.href, alt: `${LINKS.website.label}: ${LINKS.website.value}` },
  { name: 'a-link-devto', label: 'Dev.to', icon: 'devdotto', href: LINKS.devto.href, alt: `Dev.to: ${LINKS.devto.value}` },
].map((b) => ({ ...b, width: Math.ceil(2 + 16 + 16 + 8 + measure(LINK_F.font, b.label, LINK_F.size) + 18 + 2) }))

function renderButton(b) {
  return (theme) => {
    const d = createDoc({ width: b.width, height: LINK_H, theme, title: b.alt })
    const t = d.t
    const fill = b.primary ? t.button : t.surfaceTop
    const fg = b.primary ? t.buttonFg : t.fg
    d.add(`<rect x="1" y="1" width="${b.width - 2}" height="${LINK_H - 2}" rx="10" fill="${fill}" stroke="${b.primary ? fill : t.border}"/>`)
    d.add(d.logo(b.icon, { x: 17, y: (LINK_H - 16) / 2, size: 16, color: b.icon.startsWith('lucide:') || b.primary ? fg : undefined, on: fill, fallback: fg }))
    d.add(d.text(b.label, { x: 17 + 16 + 8, y: LINK_H / 2 + 5, ...LINK_F, fill: fg }))
    return d.end()
  }
}

// ───────────────────────────── section labels ─────────────────────────────

const LABEL_H = 60
export const LABELS = [
  { name: 'a-label-work', no: '01', title: 'Featured work', note: 'hackathon wins and live products' },
  { name: 'a-label-stack', no: '02', title: 'Toolbox', note: 'what I ship with' },
  { name: 'a-label-github', no: '03', title: 'On GitHub', note: 'refreshed daily by GitHub Actions' },
]

function renderLabel(l) {
  return (theme) => {
    const d = createDoc({ width: FULL, height: LABEL_H, theme, title: l.title, desc: `${l.title} — ${l.note}` })
    d.css(PHONE_CSS)
    const t = d.t
    const R = FULL - P
    const by = 38
    const dt = []
    dt.push(d.text(l.no, { x: P, y: by, font: 'mono-500', size: 12, fill: t.muted }))
    const tx = P + d.measure(l.no, { font: 'mono-500', size: 12 }) + 12
    dt.push(d.text(l.title, { x: tx, y: by, font: 'sans-600', size: 19, tracking: -0.01, fill: t.fg }))
    const te = tx + d.measure(l.title, { font: 'sans-600', size: 19, tracking: -0.01 }) + 16
    const nw = d.measure(l.note, MONO)
    dt.push(`<path d="M${te.toFixed(1)} ${by - 5}H${(R - nw - 16).toFixed(1)}" stroke="${t.ruleSoft}"/>`)
    dt.push(d.text(l.note, { x: R, y: by, ...MONO, fill: t.muted, anchor: 'end' }))
    d.add(`<g class="dt">${dt.join('')}</g>`)
    const ph = []
    ph.push(d.text(l.no, { x: PP, y: 46, font: 'mono-500', size: 28, fill: t.muted }))
    const px = PP + d.measure(l.no, { font: 'mono-500', size: 28 }) + 18
    ph.push(d.text(l.title, { x: px, y: 46, font: 'sans-600', size: 42, tracking: -0.01, fill: t.fg }))
    const pe = px + d.measure(l.title, { font: 'sans-600', size: 42, tracking: -0.01 }) + 24
    ph.push(`<path d="M${pe.toFixed(1)} 34H${FULL - PP}" stroke="${t.ruleSoft}" stroke-width="2"/>`)
    d.add(`<g class="ph">${ph.join('')}</g>`)
    return d.end()
  }
}

// ───────────────────────────── featured work ─────────────────────────────

const WORK_H = 290

function proofRow(d, f, y, R) {
  const t = d.t
  const p = f.proof
  if (p.kind === 'steps') {
    let x = HP
    const out = []
    p.items.forEach((s, i) => {
      if (i) {
        out.push(d.text('→', { x: x + 2, y: y + 16.5, font: 'sans-400', size: 14, fill: t.faint }))
        x += 22
      }
      const w = d.measure(s, MONO) + 20
      out.push(`<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="24" rx="6" fill="${t.inset}" stroke="${t.border}"/>`)
      out.push(d.text(s, { x: x + 10, y: y + 16, ...MONO, fill: t.fg2 }))
      x += w + 2
    })
    fits(`${f.key} steps`, x, R)
    return out.join('')
  }
  if (p.kind === 'metrics') {
    const colW = (R - HP) / p.items.length
    return p.items
      .map((m, i) => {
        const x = HP + i * colW
        const r = runs(
          d,
          [
            { text: `${m.before.toFixed(1)}%`, fill: t.muted, after: 6 },
            { text: '→', font: 'sans-400', fill: t.faint, after: 6 },
            { text: `${m.after.toFixed(1)}%`, fill: t.green },
          ],
          { x, y: y + 34, size: 17, font: 'sans-600' },
        )
        fits(`${f.key} metric ${i}`, r.x, x + colW - 8)
        return d.text(m.label, { x, y: y + 9, ...MONO, size: 10.5, fill: t.muted }) + r.svg
      })
      .join('')
  }
  // a single figure
  const v = d.text(p.value, { x: HP, y: y + 24, font: 'sans-600', size: 24, tracking: -0.01, fill: t.green })
  const vx = HP + d.measure(p.value, { font: 'sans-600', size: 24, tracking: -0.01 }) + 10
  fits(`${f.key} figure`, vx + d.measure(p.label, { font: 'sans-400', size: 13.5 }), R)
  return v + d.text(p.label, { x: vx, y: y + 23, font: 'sans-400', size: 13.5, fill: t.muted })
}

function renderWork(f) {
  return (theme) => {
    const d = createDoc({ width: HALF, height: WORK_H, theme, title: `${f.name} — ${f.tag}`, desc: workAlt(f) })
    const t = d.t
    const R = HALF - HP
    d.add(d.card({}))
    const c = tierColor(t, f.award.tier)
    const icon = { gold: 'trophy', silver: 'medal' }[f.award.tier]
    const b = badge(d, f.award.short, { x: HP, y: 22, fg: c, bg: tierSoft(t, f.award.tier), border: f.award.tier === 'built' ? t.border : null, icon, dot: f.award.tier === 'live' })
    d.add(b.svg)
    const tag = d.text(f.tag, { x: R, y: 38, ...MONO, size: 10.5, fill: t.muted, anchor: 'end' })
    fits(`${f.key} badge vs tag`, HP + b.w + 12 + d.measure(f.tag, { ...MONO, size: 10.5 }), R)
    d.add(tag)
    d.add(d.text(f.name, { x: HP - 1, y: 84, font: 'sans-600', size: 28, tracking: -0.015, fill: t.fg }))
    const ev = f.award.tier === 'live' ? `${f.award.event} · in production` : f.award.event
    d.add(d.text(ev, { x: HP, y: 108, font: 'sans-400', size: 13.5, fill: t.muted }))
    fits(`${f.key} event`, HP + d.measure(ev, { font: 'sans-400', size: 13.5 }), R)
    const para = d.paragraph(f.line, { x: HP, y: 140, width: R - HP, font: 'sans-400', size: 15, lineHeight: 22, fill: t.fg2, maxLines: 3 })
    d.add(para.svg)
    d.add(proofRow(d, f, 202, R))
    d.add(`<path d="M${HP} 248H${R}" stroke="${t.ruleSoft}"/>`)
    const link = `${f.link.label} ↗`
    const LF = { font: 'sans-500', size: 13 }
    const lw = d.measure(link, LF)
    d.add(d.text(link, { x: R, y: 272, ...LF, fill: t.blue, anchor: 'end' }))
    // as much of the stack as fits beside the link
    const SF = { font: 'mono-400', size: 10.5, tracking: 0.06, upper: true }
    let items = [...f.stack]
    while (items.length > 1 && d.measure(items.join(' · '), SF) > R - lw - 18 - HP) items = items.slice(0, -1)
    d.add(d.text(items.join(' · '), { x: HP, y: 271, ...SF, fill: t.muted }))
    fits(`${f.key} footer`, HP + d.measure(items.join(' · '), SF), R - lw - 12)
    return d.end()
  }
}

function workAlt(f) {
  const proof =
    f.proof.kind === 'steps'
      ? `How it works: ${f.proof.items.join(' → ')}.`
      : f.proof.kind === 'metrics'
        ? `Measured on exams the adapters never saw: ${f.proof.items.map((m) => `${m.label} ${m.before.toFixed(1)}% → ${m.after.toFixed(1)}%`).join('; ')}.`
        : `${f.proof.value} ${f.proof.label}.`
  const status = f.award.tier === 'live' ? `Live, by ${f.award.event}.` : f.award.tier === 'built' ? `Built for ${f.award.event}.` : `${f.award.short}, ${f.award.event}.`
  return `${f.name} — ${f.tag}. ${status} ${f.line} ${proof} Stack: ${f.stack.join(', ')}. Opens ${f.link.label}.`
}

// ───────────────────────────── toolbox ─────────────────────────────

const CHIP_H = 30
const CHIP_F = { font: 'sans-500', size: 13 }
const chipW = (label) => 10 + 15 + 7 + measure(CHIP_F.font, label, CHIP_F.size) + 11

/** Lay the groups out once (fonts only, no document) so both halves share one height. */
function stackLayout(groups) {
  const R = HALF - HP
  let y = 76
  const placed = []
  for (const g of groups) {
    const head = { g, y }
    y += 14
    let x = HP
    const chips = []
    for (const [slug, label] of g.items) {
      const w = chipW(label)
      if (x > HP && x + w > R) {
        x = HP
        y += CHIP_H + 8
      }
      chips.push({ slug, label, x, y, w })
      x += w + 8
    }
    y += CHIP_H + 24
    placed.push({ head, chips })
  }
  return { placed, bottom: y - 24 }
}

const STACK_SPLIT = [
  // AI + Run and Build + Data wrap to the same number of chip rows
  { name: 'a-stack-ai', title: 'AI & cloud', groups: ['AI', 'Run'].map((k) => STACK.find((g) => g.group === k)) },
  { name: 'a-stack-build', title: 'Code & data', groups: ['Build', 'Data'].map((k) => STACK.find((g) => g.group === k)) },
].map((s) => ({ ...s, layout: stackLayout(s.groups) }))
const STACK_H = Math.ceil(Math.max(...STACK_SPLIT.map((s) => s.layout.bottom)) + 26)

function renderStack(s) {
  return (theme) => {
    const d = createDoc({ width: HALF, height: STACK_H, theme, title: `Toolbox — ${s.title}`, desc: `Toolbox, ${s.title}: ${s.groups.map((g) => `${g.group} (${g.note}): ${g.items.map(([, l]) => l).join(', ')}`).join('. ')}.` })
    const t = d.t
    const R = HALF - HP
    d.add(d.card({}))
    d.add(d.text(s.title, { x: HP, y: 46, font: 'sans-600', size: 18, tracking: -0.01, fill: t.fg }))
    const n = s.groups.reduce((a, g) => a + g.items.length, 0)
    d.add(d.text(`${n} tools`, { x: R, y: 45, ...MONO, size: 10.5, fill: t.muted, anchor: 'end' }))
    for (const { head, chips } of s.layout.placed) {
      d.add(runs(d, [{ text: head.g.group, fill: t.fg2, after: 8 }, { text: head.g.note, fill: t.muted }], { x: HP, y: head.y, ...MONO, size: 10.5 }).svg)
      for (const c of chips) {
        d.add(`<rect x="${c.x.toFixed(1)}" y="${c.y}" width="${c.w.toFixed(1)}" height="${CHIP_H}" rx="8" fill="${t.chipBg}" stroke="${t.chipBorder}"/>`)
        d.add(d.logo(c.slug, { x: c.x + 10, y: c.y + (CHIP_H - 15) / 2, size: 15, on: t.chipBg, fallback: t.fg }))
        d.add(d.text(c.label, { x: c.x + 10 + 15 + 7, y: c.y + CHIP_H / 2 + 4.6, ...CHIP_F, fill: t.fg2 }))
      }
    }
    return d.end()
  }
}

// ───────────────────────────── footer ─────────────────────────────

const FOOT_H = 200

function renderFooter(theme) {
  const d = createDoc({ width: FULL, height: FOOT_H, theme, title: `${PROFILE.hiringHook} Email ${PROFILE.email}`, desc: FOOT_ALT })
  d.css(PHONE_CSS)
  const t = d.t
  const R = FULL - P
  d.add(d.card({ pattern: { kind: 'dots', step: 18, fade: { cx: 0, cy: FOOT_H, r: 380 } } }))

  const dt = []
  dt.push(liveDot(d, P + 4, 47, 4, t.green, { loop: true }))
  dt.push(d.text(PROFILE.openTo.headline, { x: P + 18, y: 51, ...MONO, fill: t.green }))
  dt.push(d.text(PROFILE.hiringHook, { x: P - 1, y: 94, font: 'sans-600', size: 27, tracking: -0.015, fill: t.fg }))
  const BW = 250
  const BX = R - BW
  fits('footer title', P + d.measure(PROFILE.hiringHook, { font: 'sans-600', size: 27, tracking: -0.015 }), BX - 24)
  const body = d.paragraph(CTA.body, { x: P, y: 126, width: BX - P - 40, font: 'sans-400', size: 14.5, lineHeight: 22, fill: t.fg2, maxLines: 3 })
  dt.push(body.svg)
  fits('footer body', 126 + (body.lines - 1) * 22 + 8, FOOT_H - 18)
  const BY = 66
  const BH = 54
  dt.push(`<rect x="${BX}" y="${BY}" width="${BW}" height="${BH}" rx="12" fill="${t.button}"/>`)
  const em = `${PROFILE.email}  →`
  const EF = { font: 'sans-600', size: 16 }
  dt.push(d.text(em, { x: BX + BW / 2, y: BY + BH / 2 + 5.5, ...EF, fill: t.buttonFg, anchor: 'middle' }))
  fits('footer button', d.measure(em, EF) + 32, BW)
  const reply = HIRE.terms.find((x) => /24 hours/.test(x.detail)) ? 'Replies within 24 hours' : 'Remote, worldwide'
  dt.push(d.text(`${reply} · ${PROFILE.timezone.split(' ')[0]}`, { x: BX + BW / 2, y: BY + BH + 28, font: 'sans-400', size: 13, fill: t.muted, anchor: 'middle' }))
  d.add(`<g class="dt">${dt.join('')}</g>`)

  const ph = []
  const PR = FULL - PP
  ph.push(liveDot(d, PP + 8, 46, 8, t.green))
  ph.push(d.text(PROFILE.openTo.headline, { x: PP + 30, y: 56, font: 'mono-500', size: 27, tracking: 0.04, upper: true, fill: t.green }))
  fits('phone footer kicker', PP + 30 + d.measure(PROFILE.openTo.headline, { font: 'mono-500', size: 27, tracking: 0.04, upper: true }), PR)
  ph.push(`<rect x="${PP}" y="84" width="${PR - PP}" height="84" rx="20" fill="${t.button}"/>`)
  const pe = `${PROFILE.email}  →`
  ph.push(d.text(pe, { x: FULL / 2, y: 140, font: 'sans-600', size: 40, fill: t.buttonFg, anchor: 'middle' }))
  fits('phone footer email', d.measure(pe, { font: 'sans-600', size: 40 }) + 40, PR - PP)
  d.add(`<g class="ph">${ph.join('')}</g>`)
  return d.end()
}

const FOOT_ALT = `${PROFILE.openTo.headline}. ${PROFILE.hiringHook} ${CTA.body} Email ${PROFILE.email}; replies within 24 hours, ${PROFILE.timezone}.`

// ───────────────────────────── registry ─────────────────────────────

export const COMPONENTS = [
  { name: 'a-hero', width: FULL, height: HERO_H, alt: HERO_ALT, href: LINKS.website.href, render: renderHero },
  ...BUTTONS.map((b) => ({ name: b.name, width: b.width, height: LINK_H, alt: b.alt, href: b.href, render: renderButton(b) })),
  ...LABELS.map((l) => ({ name: l.name, width: FULL, height: LABEL_H, alt: `${l.title} — ${l.note}`, render: renderLabel(l) })),
  ...FEATURED.map((f) => ({ name: `a-work-${f.key}`, width: HALF, height: WORK_H, alt: workAlt(f), href: f.link.href, render: renderWork(f) })),
  ...STACK_SPLIT.map((s) => ({ name: s.name, width: HALF, height: STACK_H, alt: `Toolbox, ${s.title}: ${s.groups.flatMap((g) => g.items.map(([, l]) => l)).join(', ')}`, render: renderStack(s) })),
  { name: 'a-footer', width: FULL, height: FOOT_H, alt: FOOT_ALT, href: LINKS.hire.href, render: renderFooter },
]
