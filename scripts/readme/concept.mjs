// Which design README.md uses. Both concepts are always rendered into
// assets/ (and both sets of daily images into the `output` branch), so
// switching is this one line followed by `npm run build`.
//
//   'a'  Console        compact dashboard cards (default)
//   'b'  Editorial Lite serif, transparent, mostly real text
//
// README_CONCEPT=b node build.mjs builds README.md with the other concept
// without editing this file (the preview workflow uses it).

export const DEFAULT_CONCEPT = 'a'
export const CONCEPT = process.env.README_CONCEPT || DEFAULT_CONCEPT
