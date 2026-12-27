// Export a deck: one PNG per slide at 1920x1080 (light theme, HUD hidden), then PDF and an image-only PPTX.
//   node tools/export.mjs output/<project>/presentation/index.html [--theme light|dark] [--out dir]
// Writes <deck dir>/dist/{frames/NN.png, <project>.pdf, <project>-images.pptx}. dist/ is gitignored.
import { mkdir, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { basename, dirname, join, resolve } from 'node:path'
import { args, launchBrowser, ROOT, serve } from './lib.mjs'

const a = args(); const deck = a._[0]
if (!deck) { console.error('usage: node tools/export.mjs <deck.html> [--theme light] [--out dir]'); process.exit(2) }
const project = basename(resolve(dirname(deck), '..'))
const out = resolve(a.out || join(dirname(deck), 'dist')); const frames = join(out, 'frames')
await rm(frames, { recursive: true, force: true }); await mkdir(frames, { recursive: true })
const srv = await serve(); const b = await launchBrowser()
const theme = a.theme === 'dark' ? 'dark' : 'light'
// The theme is set before the deck loads: cell scenes read their colours when the page starts,
// so switching data-theme afterwards left canvases in light colours on a dark page.
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: theme })
await p.addInitScript((theme) => { try { sessionStorage.setItem('deck-theme', theme) } catch {} }, theme)
await p.goto(srv.url(deck) + '#1'); await p.waitForTimeout(1200)
await p.evaluate((theme) => {
  document.documentElement.dataset.theme = theme
  const st = document.createElement('style'); st.textContent = '.progress,.hint,.hud{display:none!important}'; document.head.appendChild(st)
}, theme)
const n = await p.$$eval('.slide', (s) => s.length)
for (let i = 1; i <= n; i++) {
  await p.evaluate((i) => { location.hash = String(i) }, i); await p.waitForTimeout(1400)
  // One-shot entrance animations (pieces that fade in one by one) jump to their end state; loops keep running.
  await p.evaluate(() => document.getAnimations().forEach((an) => { if (an.effect?.getTiming().iterations !== Infinity) an.finish() }))
  await p.waitForTimeout(100)
  await p.screenshot({ path: join(frames, String(i).padStart(2, '0') + '.png') })
}
await b.close(); srv.close()
console.log('frames', n)
// PDF via ImageMagick, PPTX via python-pptx (uv). Both optional: skip with a note if the tool is missing.
try {
  execFileSync('sh', ['-c', `cd "${frames}" && for f in *.png; do magick "$f" -quality 82 "\${f%.png}.jpg"; done && magick [0-9]*.jpg -density 144 -page 1920x1080 "${join(out, project + '.pdf')}"`], { stdio: 'inherit' })
  console.log('pdf', join(out, project + '.pdf'))
} catch { console.error('skipped PDF: needs ImageMagick (magick)') }
try {
  execFileSync('uv', ['run', '-q', '--with', 'python-pptx', 'python', join(ROOT, 'tools/topptx.py'), frames, join(out, project + '-images.pptx')], { stdio: 'inherit' })
  console.log('pptx', join(out, project + '-images.pptx'))
} catch { console.error('skipped PPTX: needs uv (python-pptx)') }
