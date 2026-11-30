// motion.js — small, deterministic helpers for sketches that are pure functions of t.
// No Math.random, no Date, no state between frames: everything here maps (t, params) -> value.
// Works in the browser (render.mjs) and in Node (render-audio.mjs).

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, p) => a + (b - a) * p;
export const mix = (a, b, p) => a.map((v, i) => lerp(v, b[i], p)); // arrays / points
// progress 0..1 of t through [a, b]
export const seg = (t, a, b) => clamp((t - a) / (b - a));
// progress of an event that starts at `at` and lasts `dur`
export const cue = (t, at, dur = 0.5) => seg(t, at, at + dur);
// i-th item of a staggered group
export const stagger = (t, at, i, gap = 0.08, dur = 0.5) => cue(t, at + i * gap, dur);
// hold limited-animation timing ("on twos" at 12 drawings/s) for hand-made styles
export const onTwos = (t, drawingsPerSec = 12) => Math.floor(t * drawingsPerSec) / drawingsPerSec;

// ---- easing (input clamped to 0..1)
export const ease = {
  linear: (p) => clamp(p),
  inQuad: (p) => clamp(p) ** 2,
  outQuad: (p) => 1 - (1 - clamp(p)) ** 2,
  inCubic: (p) => clamp(p) ** 3,
  outCubic: (p) => 1 - (1 - clamp(p)) ** 3,
  inOutCubic: (p) => { p = clamp(p); return p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; },
  outExpo: (p) => (clamp(p) === 1 ? 1 : 1 - 2 ** (-10 * clamp(p))),
  inOutSine: (p) => -(Math.cos(Math.PI * clamp(p)) - 1) / 2,
  outBack: (p, s = 1.70158) => { p = clamp(p) - 1; return 1 + (s + 1) * p ** 3 + s * p ** 2; },
};

// ---- springs: closed-form damped oscillator, 0 -> 1, as a function of time since the event.
// Deterministic (no integration state), so any frame can be drawn alone.
export function spring(dt, { stiffness = 170, damping = 26, mass = 1 } = {}) {
  if (dt <= 0) return 0;
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w0 * dt) * (Math.cos(wd * dt) + ((zeta * w0) / wd) * Math.sin(wd * dt));
  }
  if (zeta === 1) return 1 - Math.exp(-w0 * dt) * (1 + w0 * dt);
  const r1 = -w0 * (zeta - Math.sqrt(zeta * zeta - 1)), r2 = -w0 * (zeta + Math.sqrt(zeta * zeta - 1));
  return 1 - (r2 * Math.exp(r1 * dt) - r1 * Math.exp(r2 * dt)) / (r2 - r1);
}
// Value that springs through a list of [time, target] keys (one spring per change, never a restarted ease).
export function springTrack(t, keys, opts) {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [at, target] = keys[i];
    if (t < at) break;
    v = Array.isArray(target) ? mix(v, target, spring(t - at, opts)) : lerp(v, target, spring(t - at, opts));
  }
  return v;
}

// ---- seeded randomness and noise
export function hash(...xs) {
  let h = 2166136261 >>> 0;
  for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 0x9e; h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rng(...seed) {
  let a = hash(...seed);
  const f = () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  return { f, range: (lo, hi) => lo + (hi - lo) * f(), int: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)), pick: (arr) => arr[Math.floor(f() * arr.length)], jitter: (amt) => (f() * 2 - 1) * amt };
}
// smooth 1D value noise in -1..1
export function noise1(x, seed = 0) {
  const i = Math.floor(x), fr = x - i, u = fr * fr * (3 - 2 * fr);
  const v = (k) => (hash(seed, k) / 4294967296) * 2 - 1;
  return lerp(v(i), v(i + 1), u);
}
// hand-drawn "boil": jitter points, re-seeded `boil` times per second (same t -> same jitter)
export function wobble(points, amp, seed, t, boil = 8) {
  const r = rng(seed, Math.floor(t * boil));
  return points.map(([x, y]) => [x + r.jitter(amp), y + r.jitter(amp)]);
}

// ---- scene tables
// build [{id, start, end, ...}] from [{id, dur, ...}]
export function timeline(list, start = 0) {
  let at = start;
  return list.map((s) => { const out = { ...s, start: at, end: at + s.dur }; at += s.dur; return out; });
}
// which scene is t in, and how far through it
export function sceneAt(t, scenes) {
  let i = scenes.findIndex((s) => t >= s.start && t < s.end);
  if (i < 0) i = t < scenes[0].start ? 0 : scenes.length - 1;
  const s = scenes[i];
  return { scene: s, index: i, local: t - s.start, p: seg(t, s.start, s.end) };
}

// ---- drawing helpers (canvas 2D)
export function poly(ctx, pts, close = true) {
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (close) ctx.closePath();
}
export function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
// typewriter / write-on: the first p of the string
export const writeOn = (str, p) => str.slice(0, Math.round(clamp(p) * str.length));
// largest font size <= size that fits maxWidth
export function fitText(ctx, str, maxWidth, size, font = 'sans-serif', weight = 700) {
  let s = size;
  for (; s > 8; s -= 2) { ctx.font = `${weight} ${s}px ${font}`; if (ctx.measureText(str).width <= maxWidth) break; }
  return s;
}
// layout unit: 1u = 1% of the short side, so the same code composes 16:9 and 9:16
export const unit = (env) => Math.min(env.width, env.height) / 100;

// ---- audio helpers (for audio(t) — return samples in -1..1)
export const sine = (t, hz) => Math.sin(TAU * hz * t);
export const tri = (t, hz) => 2 * Math.abs(2 * ((t * hz) % 1) - 1) - 1;
// attack/decay envelope for an event at `at`
export const env = (t, at, attack = 0.005, decay = 0.3) => (t < at ? 0 : t < at + attack ? (t - at) / attack : Math.exp(-(t - at - attack) / decay));
export const midi = (n) => 440 * 2 ** ((n - 69) / 12);
