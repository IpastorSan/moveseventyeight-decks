// Overflow check: every slide must fit at 1366x768, 1619x740 and 1920x1080 (no vertical scroll, nothing past the edge).
// Also loads the deck in scroll mode at phone size (390x844) and reports anything wider than the screen.
//   node tools/check.mjs output/<project>/presentation/index.html [--shots dir]
import { mkdir } from 'node:fs/promises'
import { args, launchBrowser, serve } from './lib.mjs'

const a = args(); const deck = a._[0]
if (!deck) { console.error('usage: node tools/check.mjs <deck.html> [--shots dir]'); process.exit(2) }
const srv = await serve(); const b = await launchBrowser(); let failed = false
if (a.shots) await mkdir(a.shots, { recursive: true })
for (const [w, h] of [[1366, 768], [1619, 740], [1920, 1080]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } })
  await p.goto(srv.url(deck) + '#1'); await p.waitForTimeout(800)
  const n = await p.$$eval('.slide', (s) => s.length); const bad = []
  for (let i = 1; i <= n; i++) {
    await p.evaluate((i) => { location.hash = String(i) }, i); await p.waitForTimeout(200)
    const r = await p.evaluate((i) => {
      const s = document.querySelectorAll('.slide')[i - 1]
      const k = [...s.querySelectorAll('*')].filter((e) => e.tagName !== 'CANVAS')
      return [Math.max(0, ...k.map((e) => e.getBoundingClientRect().bottom)), Math.max(0, ...k.map((e) => e.getBoundingClientRect().right)), s.scrollHeight > s.clientHeight + 1]
    }, i)
    if (r[0] > h - 36 || r[1] > w || r[2]) bad.push(`${i}:${r.map((x) => (typeof x === 'number' ? Math.round(x) : x)).join('/')}`)
    if (a.shots && w === 1366) await p.screenshot({ path: `${a.shots}/s${String(i).padStart(2, '0')}.png` })
  }
  console.log(w, h, n, bad.join(' ') || 'ok'); if (bad.length) failed = true
  await p.close()
}
// Phone: scroll mode, nothing wider than the viewport (tables and code scroll inside themselves).
const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
await p.goto(srv.url(deck)); await p.waitForTimeout(1000)
const wide = await p.evaluate(() => {
  const W = innerWidth, out = []
  document.querySelectorAll('.slide').forEach((s, i) => {
    const over = [...s.querySelectorAll('*')].filter((e) => !e.closest('table, pre, .anno') && e.tagName !== 'CANVAS' && e.getBoundingClientRect().right > W + 1)
    if (over.length) out.push(`${i + 1}:${over[0].tagName.toLowerCase()}${over[0].className ? '.' + String(over[0].className).split(' ')[0] : ''}`)
  })
  return { scroll: document.documentElement.classList.contains('scroll'), page: document.documentElement.scrollWidth > W + 1, out }
})
console.log('390 844 phone', wide.scroll ? 'scroll-mode' : 'NOT scroll-mode', wide.page ? 'PAGE SCROLLS SIDEWAYS' : '', wide.out.join(' ') || 'ok')
if (!wide.scroll || wide.page || wide.out.length) failed = true
if (a.shots) {
  await p.screenshot({ path: `${a.shots}/phone-top.png` })
}
await p.close(); await b.close(); srv.close(); process.exit(failed ? 1 : 0)
