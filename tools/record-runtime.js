// Injected into the deck by tools/record.mjs before any of its scripts run.
// 1. A virtual clock: performance.now, Date.now, requestAnimationFrame, timers and CSS animations only move
//    when the recorder calls __clock.step(ms), so every frame is a pure function of time.
// 2. __rec: builds the active slide up on screen (the title written in, boxes drawn, text and media revealed).
;(() => {
  let T = 0
  const T0 = Date.now()
  const rafs = new Map()
  let rafId = 0
  window.requestAnimationFrame = (cb) => { rafs.set(++rafId, cb); return rafId }
  window.cancelAnimationFrame = (id) => { rafs.delete(id) }
  const timers = new Map()
  let tid = 0
  window.setTimeout = (cb, ms = 0, ...a) => { timers.set(++tid, { cb: () => cb(...a), at: T + Math.max(0, ms), every: 0 }); return tid }
  window.setInterval = (cb, ms = 0, ...a) => { timers.set(++tid, { cb: () => cb(...a), at: T + Math.max(1, ms), every: Math.max(1, ms) }); return tid }
  window.clearTimeout = window.clearInterval = (id) => { timers.delete(id) }
  performance.now = () => T
  Date.now = () => T0 + T

  window.__clock = {
    get t() { return T },
    step(dt) {
      const end = T + dt
      for (;;) {
        let next = null
        for (const entry of timers) if (entry[1].at <= end && (!next || entry[1].at < next[1].at)) next = entry
        if (!next) break
        const [id, tm] = next
        T = Math.max(T, tm.at)
        if (tm.every) tm.at += tm.every; else timers.delete(id)
        try { tm.cb() } catch (e) { console.error(e) }
      }
      T = end
      const cbs = [...rafs.values()]
      rafs.clear()
      for (const cb of cbs) try { cb(T) } catch (e) { console.error(e) }
      // CSS animations and transitions: paused, and moved by hand. A new one starts at 0 on the frame it appears.
      for (const a of document.getAnimations()) {
        if (!a.__rec) { a.__rec = true; a.pause(); a.currentTime = 0 } else a.currentTime = (a.currentTime || 0) + dt
      }
    },
  }

  const BOX = ".card, figure, pre, table, .box, .bench, .zone, .window, .ba, blockquote, .ctxbar, .doc"
  const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3)
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const isBlock = (el) => !/^(inline|contents|none)/.test(getComputedStyle(el).display)

  /** Wraps every visible character of a heading in a span, so it can be written in one character at a time. */
  function splitChars(h) {
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT)
    const nodes = []
    while (walker.nextNode()) nodes.push(walker.currentNode)
    const chars = []
    for (const n of nodes) {
      const frag = document.createDocumentFragment()
      for (const ch of n.textContent) {
        if (/\s/.test(ch)) frag.append(ch)
        else { const s = document.createElement("span"); s.className = "rec-ch"; s.textContent = ch; frag.append(s); chars.push(s) }
      }
      n.replaceWith(frag)
    }
    return chars
  }

  /** A hand-drawn rectangle: wobbly corners, bowed sides, a small overshoot at the end. */
  function sketchRect(w, h, r) {
    const j = (k = 3) => (r() - 0.5) * k
    const pts = [[j(), j()], [w + j(), j()], [w + j(), h + j()], [j(), h + j()], [j(4), j(4)]]
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]
      d += ` Q${((x0 + x1) / 2 + j(5)).toFixed(1)},${((y0 + y1) / 2 + j(5)).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`
    }
    return d + ` l${(5 + r() * 8).toFixed(1)},${j(5).toFixed(1)}`
  }

  let units = [], overlay = null, look = "clean"

  /** Plans the build of a slide; returns how long it takes, in seconds. */
  function prepare(slide, opts = {}) {
    look = opts.look || "clean"
    const rng = mulberry(opts.seed || 78)
    units = []
    overlay = document.createElement("div")
    overlay.className = "rec-overlay"
    Object.assign(overlay.style, { position: "absolute", inset: "0", pointerEvents: "none", zIndex: "5" })
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    Object.assign(svg.style, { position: "absolute", inset: "0", width: "100%", height: "100%", overflow: "visible" })
    overlay.append(svg)
    slide.append(overlay)
    const sr = slide.getBoundingClientRect()

    const all = [...slide.querySelectorAll("*")].filter((e) => !overlay.contains(e) && !/^(STYLE|SCRIPT|BR)$/.test(e.tagName))
    const taken = new Set()
    const inside = (e) => { for (let p = e; p && p !== slide; p = p.parentElement) if (taken.has(p)) return true; return false }
    const add = (el, kind) => { taken.add(el); units.push({ el, kind }) }
    for (const e of all) {
      if (inside(e)) continue
      if (e.matches(".kicker, .progress, .chip, .plate-tag")) add(e, "fade")
      else if (e.matches("h1, h2")) add(e, "head")
      else if (e.matches(BOX)) add(e, "box")
    }
    for (const e of all) {
      if (inside(e)) continue
      if (e.matches("img, video, canvas, svg")) { add(e, "media"); continue }
      // empty shapes with a fill (bars, swatches, cells): wiped in like media
      if (!e.children.length && !e.textContent.trim()) {
        const cs = getComputedStyle(e)
        if (cs.backgroundColor !== "rgba(0, 0, 0, 0)" || cs.backgroundImage !== "none" || parseFloat(cs.borderTopWidth) > 0) add(e, "media")
        continue
      }
      if (!isBlock(e) || !e.textContent.trim()) continue
      if ([...e.children].some((k) => isBlock(k))) continue
      add(e, "text")
    }
    for (const u of units) { const r = u.el.getBoundingClientRect(); Object.assign(u, { x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height }) }
    units = units.filter((u) => u.w > 1 && u.h > 1)
    const rank = (u) => (u.kind === "fade" ? 0 : u.kind === "head" ? 1 : 2)
    units.sort((a, b) => rank(a) - rank(b) || Math.round(a.y / 60) - Math.round(b.y / 60) || a.x - b.x)

    let t = 0.2
    for (const u of units) {
      if (u.kind === "fade") { u.s = 0; u.d = 0.5; continue }
      if (u.kind === "head") {
        u.chars = splitChars(u.el)
        u.s = t
        u.d = Math.min(look === "sketch" ? 2.2 : 1.6, Math.max(0.7, u.chars.length * (look === "sketch" ? 0.06 : 0.045)))
        t = u.s + u.d + 0.2
        if (look === "clean") {
          const c = document.createElement("div")
          Object.assign(c.style, { position: "absolute", width: "4px", background: "var(--stain)", opacity: "0" })
          overlay.append(c)
          u.caret = c
        }
        continue
      }
      u.s = t
      if (u.kind === "box") {
        u.d = 0.8
        const p = document.createElementNS(svg.namespaceURI, "path")
        p.setAttribute("d", look === "sketch" ? sketchRect(u.w, u.h, rng) : `M0,0 H${u.w} V${u.h} H0 Z`)
        p.setAttribute("transform", `translate(${u.x},${u.y})`)
        Object.assign(p.style, { fill: "none", stroke: "var(--ink)", strokeWidth: look === "sketch" ? "2.6" : "2", strokeLinecap: "round", strokeLinejoin: "round" })
        svg.append(p)
        u.len = p.getTotalLength()
        p.style.strokeDasharray = String(u.len)
        u.path = p
        t += 0.4
      } else {
        u.d = u.kind === "media" ? 0.8 : Math.min(1.1, 0.35 + u.h / 300)
        t += 0.25
      }
    }
    // Game of Life plates (the deck's `plates` set): restart from their seed when their box starts being
    // drawn, so a logo held for a few seconds (the 78) is whole as it appears, not already breaking up.
    try {
      for (const pl of plates) {
        if (!slide.contains(pl.cv)) continue
        const u = units.find((x) => x.el.contains(pl.cv))
        if (u) (u.plates ||= []).push(pl)
      }
    } catch { /* deck without plates */ }
    // keep the build after the title within ~4 s on busy slides: squeeze the start times
    const head = units.filter((u) => u.kind === "head").reduce((m, u) => Math.max(m, u.s + u.d + 0.2), 0.2)
    const rest = units.filter((u) => u.kind !== "fade" && u.kind !== "head")
    const lastStart = Math.max(head, ...rest.map((u) => u.s))
    const budget = opts.build || 3.2
    if (lastStart - head > budget) rest.forEach((u) => { u.s = head + ((u.s - head) * budget) / (lastStart - head) })
    update(0)
    return Math.max(0.6, ...units.map((u) => u.s + u.d + (u.kind === "box" ? 0.45 : 0)))
  }

  /** Applies the build at t seconds after the slide appeared. */
  function update(t) {
    for (const u of units) {
      if (u.plates && !u.reseeded && t >= u.s) { u.reseeded = true; u.plates.forEach((pl) => pl.reseed()) }
      const p = clamp((t - u.s) / u.d)
      if (u.kind === "fade") u.el.style.opacity = String(ease(p))
      else if (u.kind === "head") {
        const n = u.chars.length, shown = p * n
        u.chars.forEach((c, i) => {
          c.style.opacity = shown > i ? "1" : "0"
          if (look === "sketch") {
            // each letter is outlined first, then inked in
            const ink = clamp((p * (n + 4) - i - 1) / 3) // the inking trails the outline and ends with it
            c.style.webkitTextStroke = ink < 1 ? "1.5px currentColor" : ""
            c.style.webkitTextFillColor = ink < 1 ? `color-mix(in srgb, currentColor ${Math.round(ink * 100)}%, transparent)` : ""
          }
        })
        if (u.caret) {
          const c = u.chars[Math.min(n - 1, Math.max(0, Math.ceil(shown) - 1))]
          if (c && t >= u.s) {
            const r = c.getBoundingClientRect(), o = overlay.getBoundingClientRect()
            const after = t - u.s - u.d
            const on = p < 1 || (after < 1 && Math.floor(after * 3) % 2 === 0)
            Object.assign(u.caret.style, { left: `${r.right - o.left + 3}px`, top: `${r.top - o.top + r.height * 0.14}px`, height: `${r.height * 0.72}px`, opacity: on ? "1" : "0" })
          } else u.caret.style.opacity = "0"
        }
      } else if (u.kind === "box") {
        u.path.style.strokeDashoffset = String(u.len * (1 - ease(p)))
        const f = clamp((t - u.s - u.d * 0.75) / 0.45)
        u.el.style.opacity = String(f)
        u.path.style.opacity = String(look === "sketch" ? 1 - 0.8 * f : 1 - f)
      } else if (u.kind === "media") u.el.style.clipPath = `inset(0 ${(100 - ease(p) * 100).toFixed(2)}% 0 0)`
      else u.el.style.clipPath = u.h > 70 ? `inset(0 0 ${(100 - ease(p) * 100).toFixed(2)}% 0)` : `inset(0 ${(100 - ease(p) * 100).toFixed(2)}% 0 0)`
    }
  }

  window.__rec = { prepare, update }
})()
