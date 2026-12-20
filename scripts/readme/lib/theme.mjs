// Shared layout tokens. Colours live with each concept (concepts/*/theme.mjs):
// every component is rendered once per theme, and README.md switches between
// the two with <picture> + prefers-color-scheme, which GitHub maps to the
// viewer's theme setting.

export const LAYOUT = {
  full: 850, // README content width on github.com profile pages (~846px)
  half: 415, // two halves + gap = full; they stack on narrow screens
  gap: 20,
  radius: 14,
  pad: 28,
}
