// Concept B — "Editorial Lite": the printed-page feel of the earlier profile,
// lighter. Transparent images (no cards), serif display type, real-text
// links, four featured projects, the toolbox as set text, two daily GitHub
// images and a sign-off.

import { MORE, LINKS } from '../../content.mjs'

export { THEMES, COUNTER_STYLE } from './theme.mjs'
export { COMPONENTS } from './components.mjs'
export { LIVE } from './live.mjs'

export const NAME = 'Editorial Lite'

export const PAGE = [
  ['full', 'b-masthead'],
  ['text', 'links'],
  ['full', 'b-head-work'],
  ['pair', 'b-work-tarang', 'b-work-halo'],
  ['pair', 'b-work-ratchet', 'b-work-arena'],
  ['text', 'more'],
  ['full', 'b-head-stack'],
  ['pair', 'b-stack-ai', 'b-stack-build'],
  ['live-pair', 'b-numbers', 'b-languages'],
  ['full', 'b-signoff'],
  ['counter'],
]

export const TEXT = {
  links: ({ a }) => `<p align="center">\n${[a('<b>Email me</b>', LINKS.hire.href), a('LinkedIn', LINKS.linkedin.href), a(LINKS.website.value, LINKS.website.href), a('Dev.to', LINKS.devto.href)].join(' · ')}\n</p>`,
  more: ({ a }) => {
    const items = MORE.map((m) => `${m.href ? a(m.name, m.href) : m.name} <i>(${m.kind})</i>`)
    return `<p align="center"><sub><b>Also built</b> · ${items.join(' · ')}</sub></p>`
  },
}
