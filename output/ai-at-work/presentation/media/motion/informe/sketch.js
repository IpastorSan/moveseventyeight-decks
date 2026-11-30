// Animated monthly report for a fictional client: 8 s, 16:9. Pure function of t.
import { clamp, lerp, cue, stagger, ease, spring, unit, writeOn } from './motion.js';

export const meta = { duration: 8, fps: 30, aspect: '16:9', background: '#f4f5f7', title: 'November report · Bodegas Cerro Alcotán' };

const C = { bg: '#f4f5f7', card: '#ffffff', ink: '#3d4659', body: '#384044', soft: '#c9ced8', grid: '#e3e6ec', red: '#ff2247' };
const SANS = '"Noto Sans", "DejaVu Sans", sans-serif';

const MONTHS = ['jun', 'jul', 'aug', 'sep', 'oct', 'nov'];
const FOLLOWERS = [7210, 7890, 8420, 9300, 10580, 12480];
const KPIS = [['Reach', 84300], ['Engagements', 6210], ['Top post', 'Harvest 2026']];
const T = { title: 0, bars: 1.2, count: [1.4, 4.2], badge: 4.6, kpis: 5.6 };

const pop = (t, at, k = {}) => (t < at ? 0 : spring(t - at, { stiffness: 200, damping: 16, ...k }));
const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function frame(ctx, t, env) {
  const { width: w, height: h } = env; const u = unit(env);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h);

  // title
  const L = u * 10;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.red; ctx.font = `700 ${u * 3}px ${SANS}`;
  ctx.fillText(writeOn('SOCIAL MEDIA REPORT · NOVEMBER', cue(t, T.title, 0.6)), L, u * 13);
  ctx.fillStyle = C.ink; ctx.font = `800 ${u * 6.4}px ${SANS}`;
  ctx.fillText(writeOn('Bodegas Cerro Alcotán', cue(t, T.title + 0.3, 0.7)), L, u * 21);

  // chart card
  const cx = L, cy = u * 28, cw = w * 0.56, ch = h - cy - u * 10;
  const pc = ease.outCubic(cue(t, T.title + 0.4, 0.6));
  ctx.globalAlpha = pc;
  ctx.fillStyle = C.card; ctx.beginPath(); ctx.roundRect(cx, cy + (1 - pc) * u * 4, cw, ch, u * 1.5); ctx.fill();
  ctx.globalAlpha = 1;
  const pad = u * 5, bx = cx + pad, by = cy + ch - pad - u * 3, bw = cw - pad * 2, bh = ch - pad * 2 - u * 10;
  ctx.strokeStyle = C.grid; ctx.lineWidth = u * 0.15;
  for (let k = 0; k <= 3; k++) { const y = by - (bh * k) / 3; ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + bw, y); ctx.stroke(); }
  const max = 13000, slot = bw / FOLLOWERS.length, barW = slot * 0.58;
  FOLLOWERS.forEach((v, i) => {
    const p = pop(t, T.bars + i * 0.22, { damping: 18 });
    const bhh = (v / max) * bh * p;
    const x = bx + i * slot + (slot - barW) / 2;
    const last = i === FOLLOWERS.length - 1;
    const hi = last ? clamp(cue(t, T.badge - 0.2, 0.4)) : 0;
    ctx.fillStyle = hi > 0 ? `rgb(${lerp(201, 255, hi)},${lerp(206, 34, hi)},${lerp(216, 71, hi)})` : C.soft;
    ctx.beginPath(); ctx.roundRect(x, by - bhh, barW, bhh, [u * 0.8, u * 0.8, 0, 0]); ctx.fill();
    ctx.fillStyle = C.body; ctx.font = `600 ${u * 2.4}px ${SANS}`; ctx.textAlign = 'center';
    ctx.globalAlpha = clamp(p); ctx.fillText(MONTHS[i], x + barW / 2, by + u * 3.6); ctx.globalAlpha = 1;
  });
  ctx.textAlign = 'left'; ctx.fillStyle = C.body; ctx.font = `600 ${u * 2.6}px ${SANS}`; ctx.globalAlpha = pc;
  ctx.fillText('Instagram followers', cx + pad, cy + pad + u * 1.5); ctx.globalAlpha = 1;

  // big counter
  const rx = cx + cw + u * 7;
  const pcount = ease.outCubic(cue(t, T.count[0], T.count[1] - T.count[0]));
  ctx.fillStyle = C.ink; ctx.font = `800 ${u * 13}px ${SANS}`;
  ctx.globalAlpha = clamp(cue(t, T.count[0], 0.3));
  ctx.fillText(fmt(lerp(0, FOLLOWERS[5], pcount)), rx, cy + u * 12);
  ctx.fillStyle = C.body; ctx.font = `500 ${u * 3}px ${SANS}`; ctx.fillText('followers', rx, cy + u * 17.5);
  ctx.globalAlpha = 1;

  // +18 % badge
  const pb = pop(t, T.badge, { stiffness: 260, damping: 12 });
  if (pb > 0.001) {
    ctx.save(); ctx.translate(rx + u * 37, cy + u * 17.5); ctx.scale(pb, pb); ctx.rotate(-0.08);
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.roundRect(-u * 9.5, -u * 4.5, u * 19, u * 9, u * 4.5); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `800 ${u * 5}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('+18%', 0, u * 0.3); ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  // KPI tiles
  KPIS.forEach(([label, value], i) => {
    const p = ease.outCubic(stagger(t, T.kpis, i, 0.25, 0.6));
    if (p <= 0) return;
    const ty = cy + u * 24 + i * u * 12.5 + (1 - p) * u * 5;
    ctx.globalAlpha = p;
    ctx.fillStyle = C.card; ctx.beginPath(); ctx.roundRect(rx, ty, w - rx - L, u * 10.5, u * 1.2); ctx.fill();
    ctx.fillStyle = C.red; ctx.fillRect(rx, ty, u * 0.7, u * 10.5);
    ctx.fillStyle = C.body; ctx.font = `600 ${u * 2.4}px ${SANS}`; ctx.fillText(label.toUpperCase(), rx + u * 3, ty + u * 4);
    ctx.fillStyle = C.ink; ctx.font = `800 ${u * 4.2}px ${SANS}`;
    const vp = ease.outCubic(stagger(t, T.kpis + 0.2, i, 0.25, 1.2));
    ctx.fillText(typeof value === 'number' ? fmt(value * vp) : writeOn(value, vp), rx + u * 3, ty + u * 8.8);
    ctx.globalAlpha = 1;
  });
}
