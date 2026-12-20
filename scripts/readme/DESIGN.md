# Profile README design system

The profile is generated from code in two design concepts. `concept.mjs`
picks the one README.md uses; both are always rendered, so switching is one
line plus `npm run build`.

| Concept | Look | Page |
|---|---|---|
| **a — Console** (default) | Cards on GitHub's own page colours, Instrument Sans + Geist Mono, hairline borders, one quiet dot grid. Colour only means something: green = open / live / activity, gold = 1st place, silver = 2nd place, blue = link. | hero with avatar, pitch, open to work and three proof tiles · contact buttons · four featured cards · toolbox chips · GitHub activity + languages (daily) · open-to-work footer · view counter |
| **b — Editorial Lite** | No cards: transparent images set straight onto the page. Instrument Serif display, ink + one terracotta accent, rules instead of boxes. | masthead with portrait and the two wins · real-text links · four featured entries · toolbox as set text · numbers + languages (daily) · sign-off · view counter |

```
scripts/readme/
  content.mjs        all copy and data — the only file to edit for content changes
  concept.mjs        which concept README.md uses ('a' or 'b')
  concepts/<x>/      theme.mjs (tokens) · components.mjs (static images)
                     live.mjs (daily images) · index.mjs (PAGE order, real-text blocks)
  readme.mjs         README.md template, page geometry, plain-text version, view counter
  build.mjs          renders every concept's static images to assets/ and writes README.md
  live.mjs, live/    the daily images, rendered in CI from the GitHub API (output branch)
  lib/svg.mjs        createDoc + primitives (text as outlined glyphs, cards, icons, logos…)
  lib/ui.mjs         photo, status dot, text runs, contribution grid maths
  photos/            avatar.jpg (a) and plate.jpg (b), cut from source-portrait.jpg
  preview.mjs · snap.mjs   screenshots (run in GitHub Actions, see readme-preview.yml)
```

## Voice

First person, plain, confident, never salesy. Real nouns over adjectives.
Honest status everywhere: **Live** only for DualMind Arena and links to live
sites; **Built** for hackathon / client projects. Never invent numbers, dates,
users, testimonials, awards or features — `content.mjs` is the only source of
truth (you may shorten wording, never add claims).

## Typography (outlined — never `<text>`)

Fonts: Instrument Sans (`sans-400…700`), Instrument Serif (`serif-400`,
`serif-400i`, concept b), Geist Mono (`mono-400`, `mono-500`) for kickers,
labels and data in caps with 0.12–0.14 tracking. Instrument Serif has **no
arrows** (use `sans-*` or `mono-*` for → ↗); no font has ✓ ● ★ ◆ — draw shapes
or use Lucide icons (`d.icon`) instead.

## Canvas, grid, phones

| Token | Value |
|---|---|
| full width | 850 (hero/masthead, section labels, footer/sign-off) |
| half width | 415 — pairs sit side by side on desktop (~413px) and stack on phones (~0.83×) |
| padding | 28 on full-width images, 24 inside a's half cards, 6 for b's (no card) |

Pairs on a row **must have identical heights** (the toolbox halves compute
theirs from the layout). Full-width images are drawn at ~0.41× on phones, so
every full-width component needs a **phone layer**: desktop art in
`<g class="dt">`, a re-flowed large-type version in `<g class="ph">`, and
`d.css(PHONE_CSS)` — the media query inside the SVG switches at a 600px drawn
width. Phone-layer text is ≥ 26 units (≈ 10.6px on a 358px column).
`fits()` throws during the build when anything would overflow its box.

## Motion

Quiet: things fade or slide up once, underlines swipe in, bars grow. Status
dots pulse four times and rest; at most one `loop: true` dot per image (any
running animation makes the browser re-rasterise the whole image every
frame). The fully drawn state is the base state, no `var()` inside
`@keyframes`, never animate an element that has `transform=`, and
`prefers-reduced-motion` disables everything (BASE_CSS).

## Rules

- Only `d.text` / `d.paragraph` / `runs()` for text; no `<text>`,
  `<foreignObject>`, `<script>`, remote images or external URLs inside SVGs.
  Photos are embedded as data URIs via `photo()`.
- Use theme tokens (`d.t.*`), never raw hex, so both themes stay correct.
- Each entry: `{ name, width, height, alt, href?, render(theme) }`; names
  start with the concept key (`a-…`, `b-…`); `alt` carries all of the
  image's information.
- One link per image; secondary links go in real-text rows.
- The view counter is the only external image. Previews replace it with a
  stand-in so screenshot runs never add views.
- Check both themes at desktop and phone width with the README preview
  workflow (or `snap.mjs`) before calling a component done.
