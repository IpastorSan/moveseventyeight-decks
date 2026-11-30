// Phone screenshots in scroll mode: one image per slide (or the given slide numbers).
//   node tools/phone.mjs <deck.html> <out dir> [n,n,...] [--width 390]
import { mkdir } from 'node:fs/promises'
import { args, launchBrowser, serve } from './lib.mjs'
const a = args(); const [deck, out, list] = a._
await mkdir(out, { recursive: true })
const srv = await serve(); const b = await launchBrowser()
const p = await b.newPage({ viewport: { width: Number(a.width || 390), height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
await p.goto(srv.url(deck)); await p.waitForTimeout(1200)
const n = await p.$$eval('.slide', (s) => s.length)
const which = list ? list.split(',').map(Number) : Array.from({ length: n }, (_, i) => i + 1)
for (const i of which) {
  const el = (await p.$$('.slide'))[i - 1]
  await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(700)
  await el.screenshot({ path: `${out}/p${String(i).padStart(2, '0')}.png` })
}
await b.close(); srv.close()
