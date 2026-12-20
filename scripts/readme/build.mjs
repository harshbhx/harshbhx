// Renders every concept's static images (concepts/*/components.mjs) to
// assets/<name>-{dark,light}.svg and writes the profile README.md for the
// concept chosen in concept.mjs.
//
//   npm run build                     build everything
//   node build.mjs a-hero a-work-     build only the assets whose names start with these
//                                     (README.md is only rewritten on a full build)
//   README_CONCEPT=b npm run build    README.md with concept b (assets are the same)
//
// A full build fails when README.md references an asset no component
// produced, and deletes generated assets (<name>-{dark,light}.svg) that no
// component produces any more, so CI's "committed output is stale" check
// catches renamed or removed components. Nothing is deleted after a failure.

import { readdirSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs'
import { readme, pairSide, isFull, ACTIVE } from './readme.mjs'
import { padForPair, padForFull } from './lib/svg.mjs'
import { CONCEPTS } from './concepts/index.mjs'
import { CONCEPT } from './concept.mjs'

const ASSETS = new URL('../../assets/', import.meta.url)
const ROOT = new URL('../../', import.meta.url)

const only = process.argv.slice(2)
const jobs = Object.values(CONCEPTS).flatMap((c) => c.COMPONENTS.map((entry) => ({ entry, themes: c.THEMES })))
const names = new Set()
for (const { entry } of jobs) {
  if (names.has(entry.name)) throw new Error(`two components are both called "${entry.name}"`)
  names.add(entry.name)
}
const selected = jobs.filter(({ entry }) => !only.length || only.some((p) => entry.name.startsWith(p)))
if (only.length && !selected.length) {
  console.error(`✗ no component name starts with: ${only.join(', ')}`)
  process.exit(1)
}

mkdirSync(ASSETS, { recursive: true })
const registry = new Map()
const written = new Set()
let failed = 0
for (const { entry, themes } of selected) {
  for (const theme of Object.keys(themes)) {
    try {
      const svg = entry.render(themes[theme])
      if (!svg.startsWith('<svg') || !svg.includes('<title')) throw new Error('render() must return a full SVG document from createDoc().end()')
      const m = svg.match(/^<svg[^>]*width="([\d.]+)" height="([\d.]+)"/)
      if (!m || Number(m[1]) !== entry.width || Number(m[2]) !== entry.height) {
        throw new Error(`size mismatch: entry says ${entry.width}×${entry.height}, svg is ${m && `${m[1]}×${m[2]}`}`)
      }
      // transparent side margins so every card edge lines up in the README (see readme.mjs)
      const side = pairSide(entry.name)
      const out = side ? padForPair(svg, side) : isFull(entry.name) ? padForFull(svg) : svg
      writeFileSync(new URL(`${entry.name}-${theme}.svg`, ASSETS), out)
      written.add(`${entry.name}-${theme}.svg`)
      console.log(`✓ ${entry.name}-${theme}.svg  ${(svg.length / 1024).toFixed(1)} KB`)
    } catch (e) {
      console.error(`✗ ${entry.name} (${theme}): ${e.stack || e}`)
      failed++
    }
  }
  registry.set(entry.name, entry)
}

if (!only.length) {
  const { markdown, missing } = readme(registry, ACTIVE)
  if (missing.length) {
    // readme() leaves such a block out, so the page would silently lose a section
    console.error(`✗ README.md references images that no component produced: ${missing.join(', ')} (README.md not written)`)
    failed++
  } else {
    writeFileSync(new URL('README.md', ROOT), markdown)
    console.log(`✓ README.md (concept ${CONCEPT}: ${ACTIVE.NAME})`)
  }
  if (!failed) {
    for (const f of readdirSync(ASSETS).filter((f) => /-(dark|light)\.svg$/.test(f) && !written.has(f))) {
      unlinkSync(new URL(f, ASSETS))
      console.log(`✓ removed stale ${f}`)
    }
  }
}
if (failed) {
  console.error(`${failed} failure(s)`)
  process.exit(1)
}
