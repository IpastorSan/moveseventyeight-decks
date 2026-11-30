// El Sifón: 8 s vertical promo, kinetic type. Every frame is a pure function of t.
import { TAU, clamp, lerp, cue, stagger, ease, spring, unit, noise1, rng } from './motion.js';

export const meta = { duration: 8, fps: 30, aspect: '9:16', background: '#2a1710', title: 'El Sifón · Sunday vermouth' };

const C = { bg: '#2a1710', bg2: '#3a2016', cream: '#f3e3c3', gold: '#d9a441', red: '#a8361a', red2: '#c9512a', orange: '#f29a2e', olive: '#8f9d3c', glass: 'rgba(243,227,195,0.55)' };
const SERIF = '"Noto Serif Display", "DejaVu Serif", serif';
const SANS = '"Noto Sans", "DejaVu Sans", sans-serif';

// scene times (s)
const T = { fill: [0.2, 2.2], vermut: 1.6, delos: 2.4, domingos: 2.7, clock: 4.3, name: 6.0 };

const pop = (t, at) => (t < at ? 0 : spring(t - at, { stiffness: 220, damping: 14 }));

function background(ctx, w, h, t) {
  const g = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, h * 0.75);
  g.addColorStop(0, C.bg2); g.addColorStop(1, C.bg);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // slow sunburst rays
  ctx.save(); ctx.translate(w / 2, h * 0.42); ctx.rotate(t * 0.05);
  ctx.fillStyle = 'rgba(217,164,65,0.05)';
  for (let i = 0; i < 18; i++) { ctx.rotate(TAU / 18); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-w * 0.09, -h); ctx.lineTo(w * 0.09, -h); ctx.fill(); }
  ctx.restore();
  // frame border
  const u = w / 100;
  ctx.strokeStyle = C.gold; ctx.lineWidth = u * 0.5; ctx.strokeRect(u * 4, u * 4, w - u * 8, h - u * 8);
  ctx.lineWidth = u * 0.2; ctx.strokeRect(u * 6, u * 6, w - u * 12, h - u * 12);
}

function glass(ctx, cx, cy, s, t) {
  // tumbler: trapezoid, liquid rises with a sloshing surface, ice, orange slice, olive pick
  const top = cy - s, bot = cy + s, wt = s * 0.78, wb = s * 0.62;
  const fill = ease.outCubic ? ease.outCubic(cue(t, T.fill[0], T.fill[1] - T.fill[0])) : cue(t, T.fill[0], 2);
  const level = lerp(bot - s * 0.05, top + s * 0.38, fill);
  const xAt = (y) => lerp(wb, wt, (bot - y) / (bot - top));
  // liquid
  ctx.save();
  ctx.beginPath(); ctx.moveTo(cx - wt, top); ctx.lineTo(cx + wt, top); ctx.lineTo(cx + wb, bot); ctx.lineTo(cx - wb, bot); ctx.closePath(); ctx.clip();
  const slosh = Math.sin(t * 6) * s * 0.03 * (1 - fill * 0.6);
  const lg = ctx.createLinearGradient(0, level, 0, bot); lg.addColorStop(0, C.red2); lg.addColorStop(1, C.red);
  ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(cx - wt, level + slosh);
  for (let i = 0; i <= 20; i++) { const x = cx - wt + (i / 20) * wt * 2; ctx.lineTo(x, level + slosh * Math.cos(i / 3 + t * 4)); }
  ctx.lineTo(cx + wt, bot); ctx.lineTo(cx - wt, bot); ctx.closePath(); ctx.fill();
  // bubbles rising
  for (let i = 0; i < 14; i++) {
    const r = rng(i).f; const ph = r(); const x = cx + (r() - 0.5) * wb * 1.4;
    const y = bot - ((t * 0.35 + ph) % 1) * (bot - level);
    ctx.fillStyle = 'rgba(255,220,170,0.35)'; ctx.beginPath(); ctx.arc(x + Math.sin(t * 3 + i) * s * 0.01, y, s * 0.018 * (0.6 + r()), 0, TAU); ctx.fill();
  }
  // ice cubes
  ctx.fillStyle = 'rgba(255,245,230,0.28)'; ctx.strokeStyle = 'rgba(255,245,230,0.5)'; ctx.lineWidth = s * 0.012;
  [[-0.3, 0.02, 0.2], [0.18, -0.06, -0.25], [-0.02, 0.22, 0.4]].forEach(([dx, dy, rot], i) => {
    const p = pop(t, T.fill[1] - 0.6 + i * 0.12);
    ctx.save(); ctx.translate(cx + dx * s, level + s * 0.22 + dy * s + (1 - p) * -s * 0.6); ctx.rotate(rot + Math.sin(t + i) * 0.05);
    ctx.globalAlpha = clamp(p); ctx.beginPath(); ctx.roundRect(-s * 0.16, -s * 0.16, s * 0.32, s * 0.32, s * 0.05); ctx.fill(); ctx.stroke(); ctx.restore();
  });
  ctx.restore();
  // glass outline + shine
  ctx.strokeStyle = C.glass; ctx.lineWidth = s * 0.03;
  ctx.beginPath(); ctx.moveTo(cx - wt, top); ctx.lineTo(cx - wb, bot); ctx.lineTo(cx + wb, bot); ctx.lineTo(cx + wt, top); ctx.stroke();
  ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.moveTo(cx - wb * 0.95, bot - s * 0.02); ctx.lineTo(cx + wb * 0.95, bot - s * 0.02); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = s * 0.04;
  ctx.beginPath(); ctx.moveTo(cx - wt * 0.75, top + s * 0.25); ctx.lineTo(cx - wb * 0.72, bot - s * 0.3); ctx.stroke();
  // orange slice on the rim
  const po = pop(t, T.fill[1]);
  ctx.save(); ctx.translate(cx + wt * 0.72, top + s * 0.08); ctx.scale(po, po); ctx.rotate(-0.4);
  ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(0, 0, s * 0.3, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = '#ffd08a'; ctx.beginPath(); ctx.arc(0, 0, s * 0.23, Math.PI, TAU); ctx.fill();
  ctx.strokeStyle = C.orange; ctx.lineWidth = s * 0.02;
  for (let k = 1; k < 6; k++) { const a = Math.PI + (k / 6) * Math.PI; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * s * 0.23, Math.sin(a) * s * 0.23); ctx.stroke(); }
  ctx.restore();
  // olive pick
  const pk = pop(t, T.fill[1] + 0.2);
  ctx.save(); ctx.translate(cx - wt * 0.25, top - s * 0.1 + (1 - pk) * -s * 0.8); ctx.rotate(0.35); ctx.globalAlpha = clamp(pk);
  ctx.strokeStyle = C.gold; ctx.lineWidth = s * 0.025; ctx.beginPath(); ctx.moveTo(0, -s * 0.45); ctx.lineTo(0, s * 0.55); ctx.stroke();
  ctx.fillStyle = C.olive; ctx.beginPath(); ctx.ellipse(0, s * 0.18, s * 0.1, s * 0.13, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.035, 0, TAU); ctx.fill();
  ctx.restore();
}

function word(ctx, str, x, y, size, t, at, { color = C.cream, gap = 0.05, font = SERIF, weight = 900, shadow = true, maxW = Infinity } = {}) {
  ctx.font = `${weight} ${size}px ${font}`; ctx.textBaseline = 'alphabetic';
  const full = ctx.measureText(str).width; if (full > maxW) { size *= maxW / full; ctx.font = `${weight} ${size}px ${font}`; }
  const widths = [...str].map((ch) => ctx.measureText(ch).width);
  let cx = x - widths.reduce((a, b) => a + b, 0) / 2;
  [...str].forEach((ch, i) => {
    const p = pop(t, at + i * gap);
    if (p > 0.001) {
      ctx.save(); ctx.translate(cx + widths[i] / 2, y + (1 - p) * size * 0.6); ctx.scale(1, clamp(p, 0, 1.3)); ctx.globalAlpha = clamp(p * 1.5);
      if (shadow) { ctx.fillStyle = C.red; ctx.fillText(ch, -widths[i] / 2 + size * 0.04, size * 0.05); }
      ctx.fillStyle = color; ctx.fillText(ch, -widths[i] / 2, 0); ctx.restore();
    }
    cx += widths[i];
  });
}

function clockBadge(ctx, cx, cy, u, t) {
  const p = pop(t, T.clock);
  if (p <= 0.001) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(p, p);
  const r = u * 6;
  ctx.fillStyle = C.cream; ctx.beginPath(); ctx.roundRect(-u * 43, -u * 8, u * 86, u * 16, u * 8); ctx.fill();
  // clock face sweeping 12 → 3
  const sx = -u * 33;
  ctx.strokeStyle = C.bg; ctx.lineWidth = u * 0.8; ctx.beginPath(); ctx.arc(sx, 0, r, 0, TAU); ctx.stroke();
  const sweep = ease.inOutCubic ? ease.inOutCubic(cue(t, T.clock + 0.3, 1.4)) : cue(t, T.clock + 0.3, 1.4);
  const a = -Math.PI / 2 + sweep * Math.PI / 2 * 3; // 12:00 → 3 h later on a 12-h dial = quarter turn ×… show 3 hours = 90°
  const aa = -Math.PI / 2 + sweep * (Math.PI / 2);
  ctx.fillStyle = 'rgba(168,54,26,0.35)'; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.arc(sx, 0, r * 0.85, -Math.PI / 2, aa); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.red; ctx.lineCap = 'round'; ctx.lineWidth = u * 1;
  ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + Math.cos(aa) * r * 0.75, Math.sin(aa) * r * 0.75); ctx.stroke();
  ctx.fillStyle = C.bg; ctx.font = `700 ${u * 7.2}px ${SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('12:00 to 15:00', -u * 23.5, u * 0.4);
  ctx.restore();
  void a;
}

function nameLine(ctx, w, y, u, t) {
  const p = cue(t, T.name, 0.6);
  if (p <= 0) return;
  ctx.save(); ctx.globalAlpha = p; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.gold; ctx.font = `600 ${u * 4.2}px ${SANS}`;
  ctx.fillText('B A R   E L   S I F Ó N', w / 2, y);
  const lw = u * 40 * (ease.outCubic ? ease.outCubic(cue(t, T.name + 0.2, 0.8)) : p);
  ctx.strokeStyle = C.gold; ctx.lineWidth = u * 0.4; ctx.beginPath(); ctx.moveTo(w / 2 - lw / 2, y + u * 2.5); ctx.lineTo(w / 2 + lw / 2, y + u * 2.5); ctx.stroke();
  ctx.restore();
}

export function frame(ctx, t, env) {
  const { width: w, height: h } = env; const u = unit(env);
  background(ctx, w, h, t);
  // glass: centre first, then rises to make room for the clock
  const rise = ease.inOutCubic ? ease.inOutCubic(cue(t, T.clock - 0.4, 0.8)) : cue(t, T.clock - 0.4, 0.8);
  glass(ctx, w / 2, lerp(h * 0.62, h * 0.585, rise), u * 23, t);
  ctx.textAlign = 'left';
  word(ctx, 'SUNDAY', w / 2, h * 0.17, u * 26, t, T.vermut, { gap: 0.06, maxW: w * 0.8 });
  word(ctx, 'IS FOR', w / 2, h * 0.215, u * 9, t, T.delos, { color: C.gold, gap: 0.03, shadow: false, font: SANS, weight: 700 });
  word(ctx, 'VERMOUTH', w / 2, h * 0.31, u * 20, t, T.domingos, { gap: 0.05, maxW: w * 0.8 });
  clockBadge(ctx, w / 2, h * 0.87, u, t);
  nameLine(ctx, w, h * 0.945, u, t);
  // gentle fade from black at the start
  const fin = 1 - cue(t, 0, 0.4);
  if (fin > 0) { ctx.fillStyle = `rgba(0,0,0,${fin})`; ctx.fillRect(0, 0, w, h); }
}
