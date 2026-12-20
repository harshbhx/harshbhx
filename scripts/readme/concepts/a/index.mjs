// Concept A — "Console": a compact dashboard. Hero with the proof up front,
// contact buttons, four featured cards, the toolbox, two daily GitHub cards
// and an open-to-work footer.

import { MORE } from '../../content.mjs'

export { THEMES, COUNTER_STYLE } from './theme.mjs'
export { COMPONENTS } from './components.mjs'
export { LIVE } from './live.mjs'

export const NAME = 'Console'

// Order of blocks on the page (see readme.mjs for the kinds).
export const PAGE = [
  ['full', 'a-hero'],
  ['links', 'a-link-email', 'a-link-linkedin', 'a-link-site', 'a-link-devto'],
  ['full', 'a-label-work'],
  ['pair', 'a-work-tarang', 'a-work-halo'],
  ['pair', 'a-work-ratchet', 'a-work-arena'],
  ['text', 'more'],
  ['full', 'a-label-stack'],
  ['pair', 'a-stack-ai', 'a-stack-build'],
  ['full', 'a-label-github'],
  ['live-pair', 'a-activity', 'a-languages'],
  ['full', 'a-footer'],
  ['counter'],
]

export const TEXT = {
  more: ({ a }) => {
    const items = MORE.map((m) => `${m.href ? a(m.name, m.href) : m.name} (${m.kind})`)
    return `<p align="center"><sub><b>Also built</b> · ${items.join(' · ')}</sub></p>`
  },
}
