// Concept B — "Editorial Lite": tokens.
//
// No cards: type is set straight onto GitHub's page (transparent images), so
// the profile reads like one printed page rather than a wall of tiles. Ink
// and a single terracotta accent; green only for "open" and "live". Text
// tokens are ≥ 4.5:1 on GitHub's own page colours.

const dark = {
  name: 'dark',
  page: '#0d1117',
  fg: '#eeeae3', // 15.6:1 on #0d1117
  fg2: '#cbc5bb', // 11.6:1
  muted: '#9c968c', // 6.6:1
  faint: '#4f4b45', // decoration only
  accent: '#f0875a', // 7.3:1
  accentSoft: 'rgba(240,135,90,0.35)',
  green: '#7ccb94',
  rule: '#eeeae3',
  ruleSoft: 'rgba(238,234,227,0.16)',
  bar: '#cbc5bb',

  // names the shared primitives in lib/svg.mjs read
  surfaceTop: 'none',
  surfaceBottom: 'none',
  border: 'rgba(238,234,227,0.16)',
  highlight: 'rgba(255,255,255,0)',
  grid: 'rgba(238,234,227,0.08)',
  gridLine: 'rgba(238,234,227,0.04)',
  chipBg: 'none',
  chipBorder: 'rgba(238,234,227,0.2)',
  chipFg: '#cbc5bb',
  logoTile: '#0d1117',
  violet: '#f0875a',
  terra: '#f0875a',
  glowViolet: ['#f0875a', 0],
  gradText: ['#eeeae3', '#eeeae3'],
  gradBorder: ['#4f4b45', '#4f4b45'],
}

const light = {
  name: 'light',
  page: '#ffffff',
  fg: '#1b1e2b', // 16.3:1 on #ffffff
  fg2: '#3e4050', // 10.4:1
  muted: '#6a625b', // 6.0:1
  faint: '#cfc7bc',
  accent: '#a9441f', // 6.3:1
  accentSoft: 'rgba(201,100,60,0.35)',
  green: '#2c7a4b',
  rule: '#1b1e2b',
  ruleSoft: 'rgba(27,30,43,0.14)',
  bar: '#3e4050',

  surfaceTop: 'none',
  surfaceBottom: 'none',
  border: 'rgba(27,30,43,0.14)',
  highlight: 'rgba(255,255,255,0)',
  grid: 'rgba(27,30,43,0.08)',
  gridLine: 'rgba(27,30,43,0.04)',
  chipBg: 'none',
  chipBorder: 'rgba(27,30,43,0.2)',
  chipFg: '#3e4050',
  logoTile: '#ffffff',
  violet: '#a9441f',
  terra: '#a9441f',
  glowViolet: ['#a9441f', 0],
  gradText: ['#1b1e2b', '#1b1e2b'],
  gradBorder: ['#cfc7bc', '#cfc7bc'],
}

export const THEMES = { dark, light }

/** Colours of the komarev badge in each theme (hex without #). */
export const COUNTER_STYLE = {
  style: 'flat-square',
  dark: { labelColor: '3a352f', color: 'b5552e' },
  light: { labelColor: '6a625b', color: 'a9441f' },
}
