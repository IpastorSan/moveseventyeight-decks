// Link-preview image: the deck's first slide at 1200x630, light theme, chrome hidden, with wide side margins
// so it survives being cropped to a card (cards and link previews often cut about 6% off each side).
//   node tools/og.mjs <deck.html> [--out <deck dir>/media/og.png]
import { dirname, join } from 'node:path'
import { args, launchBrowser, serve } from './lib.mjs'
const a = args(); const deck = a._[0]
const out = a.out || join(dirname(deck), 'media', 'og.png')
const srv = await serve(); const b = await launchBrowser()
const p = await b.newPage({ viewport: { width: 1200, height: 630 } })
await p.goto(srv.url(deck) + '#1'); await p.waitForTimeout(700)
await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; const st = document.createElement('style'); st.textContent = '.progress,.hint,.hud{display:none!important} .slide.title-slide{padding-inline:11vw!important} .brand{right:11vw!important;top:1.6rem!important}'; document.head.appendChild(st) })
await p.waitForTimeout(150); await p.screenshot({ path: out }); console.log(out)
await b.close(); srv.close()
