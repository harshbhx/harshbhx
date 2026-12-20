// Concept A — "Console": tokens.
//
// Cards that sit on GitHub's own page colours: graphite on the dark theme,
// white on the light theme, hairline borders, one quiet dot grid. Colour is
// only ever meaning: green = open / live / activity, gold = 1st place,
// silver = 2nd place, blue = a link. Text tokens are ≥ 4.5:1 on the card.

const dark = {
  name: 'dark',
  page: '#0d1117',
  surfaceTop: '#151b23',
  surfaceBottom: '#10151c',
  inset: '#0d1117',
  border: '#2a313c',
  borderStrong: '#3d4552',
  highlight: 'rgba(255,255,255,0.06)',

  fg: '#f0f3f6', // 16:1
  fg2: '#c5cdd6', // 11:1
  muted: '#8f99a6', // 6.1:1
  faint: '#4a5360', // decoration only

  green: '#4ade80',
  greenSoft: 'rgba(74,222,128,0.12)',
  gold: '#f2c14e',
  goldSoft: 'rgba(242,193,78,0.12)',
  silver: '#c9d1d9',
  silverSoft: 'rgba(201,209,217,0.10)',
  blue: '#79b8ff',
  blueSoft: 'rgba(121,184,255,0.10)',
  heat: ['#1b222c', '#0e4429', '#006d32', '#26a641', '#39d353'],
  other: '#5b6573',

  button: '#f0f3f6',
  buttonFg: '#0d1117',

  // names the shared primitives in lib/svg.mjs and lib/editorial.mjs read
  rule: '#f0f3f6',
  ruleSoft: '#262d37',
  grid: 'rgba(240,243,246,0.09)',
  gridLine: 'rgba(240,243,246,0.04)',
  chipBg: '#0f141a',
  chipBorder: '#2a313c',
  chipFg: '#c5cdd6',
  logoTile: '#0f141a',
  violet: '#79b8ff',
  terra: '#f2c14e',
  glowViolet: ['#4ade80', 0],
  gradText: ['#f0f3f6', '#f0f3f6'],
  gradBorder: ['#2a313c', '#2a313c'],
}

const light = {
  name: 'light',
  page: '#ffffff',
  surfaceTop: '#ffffff',
  surfaceBottom: '#f8fafb',
  inset: '#f6f8fa',
  border: '#d8dee4',
  borderStrong: '#b6bfc9',
  highlight: 'rgba(255,255,255,0)',

  fg: '#1f2328', // 15.8:1
  fg2: '#3d444d', // 10:1
  muted: '#59636e', // 6.2:1
  faint: '#c4cbd3',

  green: '#1a7f37',
  greenSoft: 'rgba(26,127,55,0.08)',
  gold: '#9a6700',
  goldSoft: 'rgba(212,167,44,0.14)',
  silver: '#59636e',
  silverSoft: 'rgba(89,99,110,0.08)',
  blue: '#0969da',
  blueSoft: 'rgba(9,105,218,0.07)',
  heat: ['#eff2f5', '#aceebb', '#4ac26b', '#2da44e', '#116329'],
  other: '#b6bfc9',

  button: '#1f2328',
  buttonFg: '#ffffff',

  rule: '#1f2328',
  ruleSoft: '#e4e8ec',
  grid: 'rgba(31,35,40,0.10)',
  gridLine: 'rgba(31,35,40,0.05)',
  chipBg: '#ffffff',
  chipBorder: '#d8dee4',
  chipFg: '#3d444d',
  logoTile: '#ffffff',
  violet: '#0969da',
  terra: '#9a6700',
  glowViolet: ['#1a7f37', 0],
  gradText: ['#1f2328', '#1f2328'],
  gradBorder: ['#d8dee4', '#d8dee4'],
}

export const THEMES = { dark, light }

/** Colours of the komarev badge in each theme (hex without #). */
export const COUNTER_STYLE = {
  style: 'flat-square',
  dark: { labelColor: '2a313c', color: '238636' },
  light: { labelColor: '59636e', color: '1a7f37' },
}
