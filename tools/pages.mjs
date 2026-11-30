// Render every page of a fixed-size HTML (carousels, social cards) to PNG at its own size, then one PDF.
//   node tools/pages.mjs <file.html> [--selector .page] [--out dir]
// Writes <out>/NN.png (one per element, deviceScaleFactor 1) and <out>/<name>.pdf, one page per image.
// Default out: <file dir>/dist/. The PDF needs ImageMagick (magick).
import { mkdir, readdir, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { args, launchBrowser, serve } from './lib.mjs'

const a = args(); const file = a._[0]
if (!file) { console.error('usage: node tools/pages.mjs <file.html> [--selector .page] [--out dir]'); process.exit(2) }
const selector = typeof a.selector === 'string' ? a.selector : '.page'
const out = resolve(a.out || join(dirname(file), 'dist'))
const name = basename(file, extname(file))
await mkdir(out, { recursive: true })
for (const f of await readdir(out)) if (/^\d+\.(png|jpg)$/.test(f)) await rm(join(out, f))

const srv = await serve(); const b = await launchBrowser()
const p = await b.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 })
await p.goto(srv.url(file), { waitUntil: 'networkidle' })
const ready = () => p.evaluate(async () => {
  await document.fonts.ready
  await Promise.all([...document.images].map((img) => img.complete ? null : new Promise((ok) => { img.onload = img.onerror = ok })))
  await Promise.all([...document.images].map((img) => img.decode?.().catch(() => {})))
})
await ready()
const pages = await p.$$(selector)
if (!pages.length) { console.error(`no elements match ${selector}`); process.exit(1) }
const pad = String(pages.length).length < 2 ? 2 : String(pages.length).length
const jpgs = []
for (let i = 0; i < pages.length; i++) {
  const box = await pages[i].evaluate((el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } })
  await p.setViewportSize({ width: box.w, height: box.h })
  await pages[i].scrollIntoViewIfNeeded(); await ready()
  const nn = String(i + 1).padStart(pad, '0')
  await pages[i].screenshot({ path: join(out, nn + '.png'), animations: 'disabled' })
  jpgs.push(nn + '.jpg')
  console.log(`${nn}.png ${box.w}x${box.h}`)
}
await b.close(); srv.close()

try {
  for (const j of jpgs) execFileSync('magick', [j.replace('.jpg', '.png'), '-quality', '88', j], { cwd: out })
  execFileSync('magick', [...jpgs, '-density', '72', `${name}.pdf`], { cwd: out })
  for (const j of jpgs) await rm(join(out, j))
  console.log('pdf', join(out, name + '.pdf'))
} catch (e) { console.error('skipped PDF: needs ImageMagick (magick)', e.message) }
