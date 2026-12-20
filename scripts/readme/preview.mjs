// Approximate GitHub's rendering of the profile README, using the local
// assets/ instead of raw.githubusercontent.com, and screenshot it.
//
//   node preview.mjs <out-dir> [--live <dir>]
//
// --live: folder holding the daily images rendered by live.mjs (the files the
//         workflow publishes to the `output` branch), e.g. from
//         `node live.mjs --out <dir>` or `--mock`. Missing ones show as a
//         dashed placeholder of the real image's size.
//
// The view counter is never requested: komarev counts every load, so each
// screenshot would add views. A local stand-in badge of the same size and
// colours takes its place (PREVIEW_VIEWS sets the number it shows).
// Writes desktop-dark.png, desktop-light.png, phone-dark.png, phone-light.png
// plus <name>-<n>.png slices of each (≤1500px tall) for easy viewing.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { marked } from 'marked'
import { chromium, firefox } from 'playwright'
import { ASSET_BASE, OUTPUT_BASE, pairSide, isFull } from './readme.mjs'
import { PAIR_GUTTER, FULL_GUTTER } from './lib/svg.mjs'
import { CONCEPTS } from './concepts/index.mjs'
import { COUNTER } from './content.mjs'

const require = createRequire(import.meta.url)
const args = process.argv.slice(2)
const outDir = resolve(args[0] || '.preview')
const liveIdx = args.indexOf('--live')
const liveDir = liveIdx > -1 ? resolve(args[liveIdx + 1]) : null
mkdirSync(outDir, { recursive: true })

const root = new URL('../../', import.meta.url).pathname
const assets = `${root}assets/`
let md = readFileSync(`${root}README.md`, 'utf8')

// Dashed stand-in with the real image's size and transparent side margins.
const LIVE = new Map(Object.values(CONCEPTS).flatMap((c) => c.LIVE).map((c) => [c.name, c]))
const placeholder = (file) => {
  const name = file.replace(/-(dark|light)\.svg$/, '')
  const img = LIVE.get(name)
  if (!img) throw new Error(`README links to ${file} on the output branch, but live/ renders no "${name}"`)
  const g = pairSide(name) ? PAIR_GUTTER : isFull(name) ? FULL_GUTTER : 0
  const [w, h] = [img.width + 2 * g, img.height]
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect x="${g + 1}" y="1" width="${w - 2 * g - 2}" height="${h - 2}" rx="16" fill="none" stroke="#888" stroke-dasharray="6 6"/><text x="${w / 2}" y="${h / 2 + 5}" text-anchor="middle" font-family="monospace" font-size="13" fill="#888">${file} (built in CI)</text></svg>`)
  )
}

md = md.replaceAll(ASSET_BASE, `file://${assets}`)
md = md.replace(new RegExp(OUTPUT_BASE.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '([\\w-]+\\.svg)', 'g'), (_, file) => {
  const local = liveDir && `${liveDir}/${file}`
  return local && existsSync(local) ? `file://${local}` : placeholder(file)
})

// Stand-in for the komarev badge (flat-square, its colours taken from the URL).
const views = process.env.PREVIEW_VIEWS || '000'
md = md.replace(new RegExp(COUNTER.base.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '\\?[^"]+', 'g'), (url) => {
  const q = new URLSearchParams(url.replace(/&amp;/g, '&').split('?')[1])
  const label = q.get('label') || 'Profile views'
  const lw = Math.round(label.length * 6.4 + 12)
  const vw = Math.round(views.length * 7.2 + 12)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lw + vw}" height="20"><rect width="${lw}" height="20" fill="#${q.get('labelColor')}"/><rect x="${lw}" width="${vw}" height="20" fill="#${q.get('color')}"/><g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11"><text x="6" y="14">${label}</text><text x="${lw + 6}" y="14">${views}</text></g></svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
})

const body = marked.parse(md, { gfm: true })
const css = (theme) => readFileSync(require.resolve(`github-markdown-css/github-markdown-${theme}.css`), 'utf8')

// The profile README box: 846px content on desktop, 358px on a 390px phone.
const page = (theme, phone) => `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${css(theme)}
body{margin:0;background:${theme === 'dark' ? '#0d1117' : '#ffffff'}}
.box{box-sizing:border-box;margin:${phone ? '0' : '24px auto'};width:${phone ? '100%' : '896px'};border:${phone ? '0' : `1px solid ${theme === 'dark' ? '#30363d' : '#d1d9e0'}`};border-radius:6px;padding:${phone ? '16px' : '24px'}}
.markdown-body img{max-width:100%;box-sizing:content-box}
</style></head><body><div class="box"><article class="markdown-body">${body}</article></div></body></html>`

// FIREFOX=/path/to/firefox renders with Firefox instead (cross-browser check)
const browser = process.env.FIREFOX
  ? await firefox.launch({ executablePath: process.env.FIREFOX })
  : await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
for (const [name, theme, width] of [
  ['desktop-dark', 'dark', 1280],
  ['desktop-light', 'light', 1280],
  ['phone-dark', 'dark', 390],
  ['phone-light', 'light', 390],
]) {
  const file = `${outDir}/${name}.html`
  writeFileSync(file, page(theme, width < 600))
  const p = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: theme, deviceScaleFactor: width < 600 ? 2 : 1 })
  const broken = []
  p.on('requestfailed', (r) => broken.push(r.url().slice(0, 120)))
  await p.goto(`file://${file}`, { waitUntil: 'load' })
  // Grow the viewport to the whole page: Chromium does not run animations in
  // off-screen SVG images, so they would be captured at their first frame.
  await p.waitForTimeout(500)
  const fullH = await p.evaluate(() => document.documentElement.scrollHeight)
  await p.setViewportSize({ width, height: fullH })
  await p.reload({ waitUntil: 'load' })
  await p.waitForTimeout(4500)
  const info = await p.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    overflow: document.documentElement.scrollWidth > window.innerWidth,
    broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => (i.currentSrc || i.src).slice(0, 120)),
  }))
  await p.screenshot({ path: `${outDir}/${name}.png` })
  // slices
  const sliceH = width < 600 ? 1400 : 1500
  for (let i = 0, y = 0; y < info.height; i++, y += sliceH) {
    await p.screenshot({ path: `${outDir}/${name}-${i}.png`, clip: { x: 0, y, width, height: Math.min(sliceH, info.height - y) } })
  }
  console.log(name, JSON.stringify({ ...info, failed: broken }))
  await p.close()
}
await browser.close()
