// Record slides as a video where each slide builds itself up: the title written in, boxes drawn, text
// and media revealed, while the deck's own animations and videos play. Frame-exact (a virtual clock in
// the page, see record-runtime.js), piped to ffmpeg as H.264.
//   node tools/record.mjs <deck.html> --slides 1,4,6 [--look clean|sketch] [--hold 2.5] [--fps 30]
//        [--theme light|dark] [--out file.mp4] [--stills 0.5,2,4]   (stills: PNGs at those seconds, no video)
//        [--end "Title|line"]   (closes with the deck's last slide, rewritten with that text)
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { args, launchBrowser, serve } from './lib.mjs'

const a = args(); const deck = a._[0]
if (!deck || !a.slides) { console.error('usage: node tools/record.mjs <deck.html> --slides 1,4,6 [--look clean|sketch] [--out file.mp4]'); process.exit(2) }
const look = a.look || 'clean', fps = Number(a.fps || 30), hold = Number(a.hold || 2.5), dt = 1000 / fps
const list = String(a.slides).split(',').map(Number)
// --end "Title|line": the deck's last slide, rewritten for this recording only, closes the video.
const end = a.end ? String(a.end).split('|') : null
const out = resolve(a.out || join(dirname(deck), '..', 'twitter', 'dist', `record-${look}.mp4`))
await mkdir(dirname(out), { recursive: true })

const srv = await serve(); const b = await launchBrowser()
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
await p.addInitScript({ path: join(dirname(fileURLToPath(import.meta.url)), 'record-runtime.js') })
await p.goto(srv.url(deck) + '#1')
await p.evaluate(async (theme) => {
  document.documentElement.dataset.theme = theme
  const st = document.createElement('style'); st.textContent = '.progress,.hint,.hud{display:none!important}'; document.head.appendChild(st)
  await document.fonts.ready
}, a.theme || 'light')
await p.evaluate(() => { for (let i = 0; i < 5; i++) window.__clock.step(16) }) // let the deck set itself up
if (end) {
  const n = await p.evaluate(([title, line]) => {
    const all = document.querySelectorAll('.slide'), last = all[all.length - 1]
    const h = last.querySelector('h1, h2')
    if (h) h.innerHTML = title.replace(/\.$/, '') + '<span class="dot">.</span>'
    let para = last.querySelector('p')
    if (line) { if (!para) { para = document.createElement('p'); h.after(para) } para.textContent = line }
    return all.length
  }, end)
  list.push(n)
}

const stills = a.stills ? String(a.stills).split(',').map(Number) : null
let ff
if (!stills) {
  ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] })
}
let frames = 0
for (const [k, n] of list.entries()) {
  const dur = await p.evaluate(({ n, look, seed }) => {
    window.show(n - 1)
    window.__clock.step(0)
    return window.__rec.prepare(document.querySelector('.slide.active'), { look, seed })
  }, { n, look, seed: 78 + n })
  const total = dur + hold + (k === list.length - 1 ? 0.5 : 0)
  const count = Math.round(total * fps)
  const shots = stills ? new Set(stills.map((s) => Math.round(s * fps))) : null
  for (let f = 0; f < count; f++) {
    if (shots && !shots.has(f)) { await p.evaluate((dt) => window.__clock.step(dt), dt); continue }
    await p.evaluate(async ({ t }) => {
      window.__rec.update(t)
      // videos on the slide follow the virtual clock too
      const vids = [...document.querySelectorAll('.slide.active video')]
      await Promise.all(vids.map((v) => new Promise((ok) => {
        v.pause(); const target = v.duration ? t % v.duration : t
        if (Math.abs(v.currentTime - target) < 0.001) return ok()
        v.addEventListener('seeked', ok, { once: true }); v.currentTime = target; setTimeout(ok, 1500)
      })))
    }, { t: f / fps })
    const png = await p.screenshot({ type: 'png' })
    if (stills) {
      const file = out.replace(/\.mp4$/, `-s${n}-${(f / fps).toFixed(1)}.png`); await (await import('node:fs/promises')).writeFile(file, png); console.log(file)
    } else { if (!ff.stdin.write(png)) await new Promise((ok) => ff.stdin.once('drain', ok)) }
    frames++
    await p.evaluate((dt) => window.__clock.step(dt), dt)
  }
  console.log(`slide ${n}: ${total.toFixed(1)} s (${count} frames)`)
}
await b.close(); srv.close()
if (ff) { ff.stdin.end(); await new Promise((ok) => ff.on('close', ok)); console.log(out, `${(frames / fps).toFixed(1)} s`) }
