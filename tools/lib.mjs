// Shared by the tools: a static file server for the repo and a headless Chromium-family browser.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

export const ROOT = resolve(fileURLToPath(import.meta.url), '../..')
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.json': 'application/json', '.woff2': 'font/woff2' }

/** Serves the repo root on a free port. Returns { url(path), close() }. Supports Range requests so videos play. */
export async function serve() {
  const server = createServer(async (req, res) => {
    try {
      const path = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname))
      if (!path.startsWith(ROOT)) { res.writeHead(403).end(); return }
      let file = path
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html')
      const body = await readFile(file)
      const type = TYPES[extname(file).toLowerCase()] || 'application/octet-stream'
      const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '')
      if (range) {
        const start = Number(range[1] || 0), end = range[2] ? Number(range[2]) : body.length - 1
        res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 })
        res.end(body.subarray(start, end + 1))
      } else {
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, 'Accept-Ranges': 'bytes' }).end(body)
      }
    } catch { res.writeHead(404).end() }
  })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  const base = `http://127.0.0.1:${server.address().port}`
  return {
    url: (file) => `${base}/${relative(ROOT, resolve(file)).split(sep).join('/')}`,
    close: () => server.close(),
  }
}

/** $DECK_BROWSER (an executable path), else installed Chrome, else Edge, else Playwright's Chromium. */
export async function launchBrowser() {
  const args = ['--force-device-scale-factor=1', '--autoplay-policy=no-user-gesture-required']
  const tries = [...(process.env.DECK_BROWSER ? [{ executablePath: process.env.DECK_BROWSER }] : []), { channel: 'chrome' }, { channel: 'msedge' }, {}]
  for (const t of tries) {
    try { return await chromium.launch({ headless: true, args, ...t }) } catch { /* next */ }
  }
  console.error('No browser found. Install Google Chrome, run `npx playwright-core install chromium`, or set DECK_BROWSER.')
  process.exit(1)
}

/** Parses --key value / --flag arguments after the positional ones. */
export function args(argv = process.argv.slice(2)) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) { const k = argv[i].slice(2); out[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true }
    else out._.push(argv[i])
  }
  return out
}
