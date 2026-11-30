// Copy a deck to a website's static folder: presentation/ without dist/ or media sources (motion/,
// newsletter/), with media paths made absolute so the page works at /base and /base/.
//   node tools/publish.mjs output/<project>/presentation <static dir>/<path> --base /<path>/ [--url <canonical page URL>]
import { cp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// No dependencies (no lib.mjs), so other repos can run it without installing this one's tools.
function args(argv = process.argv.slice(2)) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) { const k = argv[i].slice(2); out[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true }
    else out._.push(argv[i])
  }
  return out
}

const a = args(); const [src, dest] = a._
if (!src || !dest || !a.base) { console.error('usage: node tools/publish.mjs <presentation dir> <dest dir> --base /path/ [--url canonical]'); process.exit(2) }
const base = a.base.endsWith('/') ? a.base : a.base + '/'
await rm(dest, { recursive: true, force: true })
await cp(src, dest, { recursive: true, filter: (p) => !/\/(dist|motion|newsletter)(\/|$)/.test(p.slice(src.length)) })
let html = await readFile(join(dest, 'index.html'), 'utf8')
html = html.replace(/(["'(])media\//g, `$1${base}media/`)
if (a.url) html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${a.url}$2`).replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${a.url}$2`)
await writeFile(join(dest, 'index.html'), html)
console.log('published', dest)
