// README.md template. Images are referenced by absolute raw.githubusercontent
// URLs because GitHub does not rewrite relative paths inside <picture srcset>.
//
// The page is the PAGE list of the concept chosen in concept.mjs. Block kinds:
//  full       one full-width image
//  pair       two half-width images: side by side on desktop, stacked on phones
//  links      a row of small button images, each its own link
//  live-pair  two half-width images rebuilt daily by GitHub Actions (output branch)
//  text       real Markdown/HTML text from the concept's TEXT
//  counter    the profile view counter (komarev, see content.mjs COUNTER)

import { PROFILE, LINKS, ARENA, WORK, FEATURED, PRINCIPLES, HIRE, NOW, STACK, CTA, COUNTER } from './content.mjs'
import { LAYOUT } from './lib/theme.mjs'
import { PAIR_GUTTER, FULL_GUTTER } from './lib/svg.mjs'
import { CONCEPTS } from './concepts/index.mjs'
import { CONCEPT } from './concept.mjs'

const REPO = 'harshbhx/harshbhx'
export const ASSET_BASE = `https://raw.githubusercontent.com/${REPO}/main/assets/`
export const OUTPUT_BASE = `https://raw.githubusercontent.com/${REPO}/output/`

if (!CONCEPTS[CONCEPT]) throw new Error(`concept.mjs: unknown concept "${CONCEPT}" (have: ${Object.keys(CONCEPTS).join(', ')})`)
export const ACTIVE = CONCEPTS[CONCEPT]

// Asset names are prefixed by concept ("a-hero", "b-masthead"), so one lookup
// over every concept's page tells build.mjs and live.mjs how to pad each file.
const ALL_PAGES = Object.values(CONCEPTS).flatMap((c) => c.PAGE)

/** Which side of a pair an asset sits on (build.mjs / live.mjs pad every half). */
export function pairSide(name) {
  for (const [kind, a, b] of ALL_PAGES) if (kind === 'pair' || kind === 'live-pair') {
    if (name === a) return 'left'
    if (name === b) return 'right'
  }
  return null
}

/** True for full-width blocks (padded like the halves so card edges line up). */
export const isFull = (name) => ALL_PAGES.some(([kind, n]) => (kind === 'full' || kind === 'live-full') && n === name)

// ── Geometry ────────────────────────────────────────────────────────────────
// github.com draws the profile README in an 846px column on desktop (358px on
// a 390px phone); two images on one line are separated by one ~4.4px space.
// Halves carry an 8-unit transparent margin each side (431 units), full-width
// blocks 16 units (882), so every card edge lines up on desktop and phone.
const COLUMN = 846
const SPACE = 4.4
const HALF_SRC = LAYOUT.half + 2 * PAIR_GUTTER // 431
const FULL_SRC = LAYOUT.full + 2 * FULL_GUTTER // 882
export const FULL_W = COLUMN
const fullInset = (FULL_GUTTER * FULL_W) / FULL_SRC
export const HALF_W = Math.round(((COLUMN - SPACE) / 2 - fullInset) / (1 - PAIR_GUTTER / HALF_SRC)) // 413
if (2 * HALF_W + SPACE > COLUMN) throw new Error(`a pair (${2 * HALF_W}px + space) no longer fits the ${COLUMN}px column`)

/** Width attribute the README gives an asset on desktop (null: its own width). */
export function displayWidth(name) {
  if (pairSide(name)) return HALF_W
  if (isFull(name)) return FULL_W
  return null
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function picture(base, name, alt, width) {
  return [
    '<picture>',
    `<source media="(prefers-color-scheme: dark)" srcset="${base}${name}-dark.svg">`,
    `<source media="(prefers-color-scheme: light)" srcset="${base}${name}-light.svg">`,
    `<img src="${base}${name}-dark.svg" alt="${esc(alt)}"${width ? ` width="${width}"` : ''}>`,
    '</picture>',
  ].join('')
}

const linked = (html, href) => (href ? `<a href="${esc(href)}">${html}</a>` : html)
const a = (label, href) => `<a href="${esc(href)}">${label}</a>`

/** komarev badge URL in one theme's colours (same key: only one source loads per view). */
export function counterUrl(style, colors) {
  const q = new URLSearchParams({ username: COUNTER.key, label: COUNTER.label, color: colors.color, labelColor: colors.labelColor, style })
  return `${COUNTER.base}?${q.toString().replace(/\+/g, '%20')}`
}

function counter(concept) {
  const s = concept.COUNTER_STYLE
  const alt = `${COUNTER.label}, counted by komarev.com`
  return [
    '<p align="center">',
    `<picture><source media="(prefers-color-scheme: dark)" srcset="${esc(counterUrl(s.style, s.dark))}"><source media="(prefers-color-scheme: light)" srcset="${esc(counterUrl(s.style, s.light))}"><img src="${esc(counterUrl(s.style, s.light))}" alt="${alt}"></picture>`,
    '</p>',
  ].join('\n')
}

export function readme(registry, concept = ACTIVE) {
  const missing = []
  const img = (name, opts = {}) => {
    const e = registry.get(name)
    if (!e) {
      missing.push(name)
      return null
    }
    return linked(picture(ASSET_BASE, e.name, e.alt, opts.width ?? displayWidth(e.name) ?? e.width), opts.href ?? e.href)
  }
  const liveByName = new Map(concept.LIVE.map((l) => [l.name, l]))
  const live = (name) => {
    const l = liveByName.get(name)
    if (!l) {
      missing.push(name)
      return null
    }
    return linked(picture(OUTPUT_BASE, name, l.readmeAlt, displayWidth(name)), l.href)
  }
  const p = (parts) => (parts.filter(Boolean).length ? `<p align="center">\n${parts.filter(Boolean).join('\n')}\n</p>` : null)

  const blocks = []
  for (const [kind, ...names] of concept.PAGE) {
    if (kind === 'full' || kind === 'pair' || kind === 'links') blocks.push(p(names.map((n) => img(n))))
    else if (kind === 'live-pair' || kind === 'live-full') blocks.push(p(names.map(live)))
    else if (kind === 'text') blocks.push(concept.TEXT[names[0]]({ a, esc }))
    else if (kind === 'counter') blocks.push(counter(concept))
    else throw new Error(`readme.mjs: unknown block kind "${kind}"`)
  }

  const markdown = [
    '<!-- Generated by scripts/readme (npm run build). Edit scripts/readme/content.mjs, not this file. -->',
    '',
    blocks.filter(Boolean).join('\n\n'),
    '',
    plainText(),
    '',
  ].join('\n')
  return { markdown, missing }
}

// A text version of everything in the images, for screen readers, search
// engines, translation and anyone with images turned off.
function plainText() {
  const L = LINKS
  const links = (w) => (w.links.length ? ` — ${w.links.map((l) => `[${l.label}](${l.href})`).join(' · ')}` : '')
  const featured = new Set(FEATURED.map((f) => f.key))
  const lines = [
    '<details>',
    '<summary>Plain-text version</summary>',
    '',
    `**${PROFILE.name}** — ${PROFILE.role} · CS at ${PROFILE.university} · ${PROFILE.location}`,
    '',
    `> ${PROFILE.deck}`,
    '',
    PROFILE.intro,
    '',
    `- **${PROFILE.openTo.headline}:** ${PROFILE.openTo.types.join(', ')} · ${PROFILE.openTo.note}`,
    `- **Based in:** ${PROFILE.location} · ${PROFILE.timezone}`,
    '',
    '**Featured work**',
    '',
    ...FEATURED.map((f) => {
      const status = f.award.tier === 'live' ? `live, by ${f.award.event}` : f.award.tier === 'built' ? `built for ${f.award.event}` : `${f.award.short}, ${f.award.event}`
      const w = WORK.find((x) => x.key === f.key)
      const more = w ? links(w) : ` — [${ARENA.url}](${ARENA.href}) · [Docs](${L.docs.href})`
      return `- **${f.name}** (${status}) — ${w ? w.summary : `${ARENA.problem} ${ARENA.approach}`}${more}`
    }),
    '',
    '**Also built**',
    '',
    ...WORK.filter((w) => !featured.has(w.key)).map((w) => `- **${w.name}** — ${w.kind}${w.event ? ` · built ${w.eventPhrase || `for ${w.event}`}` : ''}. ${w.deck}${links(w)}`),
    '',
    '**Working together**',
    '',
    HIRE.deck,
    '',
    ...HIRE.services.map((x) => `- **${x.title}** (${x.time}) — ${x.detail}`),
    ...HIRE.terms.map((x) => `- **${x.title}:** ${x.detail}`),
    '',
    ...NOW.map((n) => `- **${n.label}:** ${n.text}`),
    '',
    '_How I work_',
    '',
    ...PRINCIPLES.map((x, i) => `${i + 1}. **${x.title}.** ${x.why}`),
    '',
    '**Toolbox**',
    '',
    ...STACK.map((g) => `- **${g.group}:** ${g.items.map(([, label]) => label).join(', ')}`),
    '',
    '**Contact**',
    '',
    `${CTA.kicker} ${CTA.body} [${L.hire.label}](${L.hire.href}).`,
    '',
    [`Email: [${L.email.value}](${L.email.href})`, `[LinkedIn](${L.linkedin.href})`, `[GitHub](${L.github.href})`, `[Dev.to](${L.devto.href})`, `[${L.website.value}](${L.website.href})`, `Discord: ${L.discord.value}`].join(' · '),
    '',
    '</details>',
  ]
  return lines.join('\n')
}
