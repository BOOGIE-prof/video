// «Засыпай с 22 до 23» — style «Ночной циферблат»: deep indigo night, a 24-hour dial as the recurring
// motif (melatonin drawn as a lilac tide around it), warm lamp light vs cold screen light, Oswald + Inter.
// Pure function of time: window.seek(t) paints frame t. Text-only (no voice-over): on-screen captions
// timed for reading, beat times in timeline.js (captions.py). Anatomy: BioRender brain + heart (assets/br), everything else drawn here.
import * as M from './lib/motion.js';
import { DURATION, L, SUBS } from './timeline.js';
const { W, H, E, clamp, lerp, TAU, hash01 } = M;

const COVER = new URLSearchParams(location.search).has('cover');
const P = 60 / 118;   // must match beats.json period (offset 0)
const OF = (s, w = 700) => `${w} ${Math.round(s)}px Oswald`;
const IF = (s, w = 700) => `${w} ${Math.round(s)}px Inter`;
const C = {
  bg0: '#04061A', bg1: '#111A44', moon: '#E9ECFF', lilac: '#B9A6FF', violet: '#7D6BFF', amber: '#FFB547', blue: '#4FC3FF',
  red: '#FF5D6C', mint: '#6EF0B5', white: '#F4F5FF', dim: 'rgba(233,236,255,0.6)', ink: '#0A0E2A',
};
const st = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const lin = (t, a, b) => clamp((t - a) / (b - a));
const win = (t, a, b, f = 0.4) => st(t, a, a + f) * (1 - st(t, b - f, b));
const R = (i, s = 1) => hash01(i, s);
const rgba = (hex, a) => { const [r, g, b] = M.hexRgb(hex); return `rgba(${r},${g},${b},${a})`; };
const at = (id, f = 0) => L[id][0] + f * (L[id][1] - L[id][0]);   // time inside a narration line
const pop = (t, a) => { const x = t - a; return x < 0 ? 0 : 1 + M.wobble(x, 1.6, 6) * 0.12 * (1 - Math.min(1, x * 3)) - (1 - E.outBack(clamp(x / 0.35))); };

// ------------------------------------------------------------------ scene table [start, end]
const S = {
  hook: [0, at('scn') - 0.1], brain: [at('scn') - 0.1, at('curve') - 0.2], dial: [at('curve') - 0.2, at('light') - 0.3],
  light: [at('light') - 0.3, at('deep') - 0.3], deep: [at('deep') - 0.3, at('proof') - 0.3], proof: [at('proof') - 0.3, at('mood') - 0.3],
  mood: [at('mood') - 0.3, at('harm') - 0.3], harm: [at('harm') - 0.3, at('tips') - 0.3], tips: [at('tips') - 0.3, at('end') - 0.25],
  end: [at('end') - 0.25, DURATION + 1],
};
const HITS_S = [
  [0.3, 'open', 'sub', { len: 0.6 }], [1.4, 'dial', 'whoosh', { len: 0.8, from: 400, to: 1600 }], [3.0, 'sector', 'bell', { pitch: 'E6' }],
  [S.brain[0], 'cut', 'whoosh', { len: 0.8, from: 1600, to: 400 }], [at('scn', 0.55), 'scn', 'pop', { pitch: 'A5', to: 'E6' }],
  [at('eye', 0.1), 'light', 'whoosh', { len: 0.6, from: 3000, to: 900 }], [at('eye', 0.7), 'signal', 'tick'],
  [at('pin', 0.35), 'pulse', 'tick'], [at('pin', 0.55), 'pineal', 'pop', { pitch: 'E5', to: 'B5' }], [at('mel', 0.5), 'mel', 'bell', { pitch: 'A5' }],
  [S.dial[0], 'cut', 'whoosh', { len: 0.8, from: 400, to: 1600 }], [at('curve', 0.75), 'peak', 'bell', { pitch: 'E6' }], [at('gate', 0.45), 'gate', 'impact'],
  [S.light[0], 'lamp', 'click'], [at('gooley', 0.55), 'stat', 'pop', { pitch: 'C5', to: 'G5' }], [at('gooley', 0.82), 'stat', 'pop', { pitch: 'E5', to: 'B5' }],
  [at('phone', 0.05), 'phone', 'click'], [at('phone', 0.55), 'shift', 'whoosh', { len: 0.7, from: 900, to: 300 }],
  [S.deep[0], 'cut', 'whoosh', { len: 0.8, from: 1600, to: 400 }], [at('gh', 0.3), 'gh', 'bell', { pitch: 'A5' }], [at('short', 0.6), 'alarm', 'tick'], [at('short', 0.85), 'bar', 'impact'],
  [S.proof[0], 'cut', 'whoosh', { len: 0.8, from: 400, to: 1600 }], [at('best', 0.3), 'bar', 'click'], [at('best', 0.75), 'min', 'bell', { pitch: 'E6' }],
  [at('late', 0.2), 'bar', 'pop', { pitch: 'A4', to: 'E5' }], [at('early', 0.3), 'bar', 'pop', { pitch: 'A4', to: 'E5' }],
  [S.mood[0], 'cut', 'whoosh', { len: 0.8, from: 1600, to: 400 }], [at('mood', 0.5), 'arrow', 'pop', { pitch: 'C5', to: 'G5' }], [at('mood', 0.62), 'arrow', 'pop', { pitch: 'E5', to: 'B5' }],
  [S.harm[0], 'cut', 'whoosh', { len: 0.8, from: 400, to: 1600 }],
  [S.tips[0], 'cut', 'whoosh', { len: 0.8, from: 1600, to: 400 }],
  [S.end[0], 'end', 'sub', { len: 0.8 }], [at('end', 0.3), 'end', 'bell', { pitch: 'E5' }],
];
const HCARD = [0.28, 0.38, 0.55, 0.8];   // harm cards, fraction of the 'harm' line
HCARD.forEach((f) => HITS_S.push([at('harm', f), 'card', 'click']));
[0.08, 0.45, 0.8].forEach((f) => HITS_S.push([at('tips', f), 'tip', 'click']));
const HITS = HITS_S.map(([t, ...r]) => [t / P, ...r]);

let IMG = {}, STARS = null, GRAIN = null, BLOOM = null;
function pic(g, k, x, y, w, a = 1, rot = 0) {
  const im = IMG[k]; if (!im || a <= 0) return; const h = w * im.height / im.width;
  g.save(); g.globalAlpha *= a; g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
}

// ------------------------------------------------------------------ helpers
function txt(g, s, x, y, f, col, align = 'center', track = 0) {
  g.font = f; g.fillStyle = col; g.textAlign = align; g.letterSpacing = `${track}px`; g.fillText(s, x, y); g.letterSpacing = '0px'; g.textAlign = 'left';
}
function glowTxt(g, s, x, y, f, col, blur = 28, align = 'center', track = 0) {
  g.save(); g.shadowColor = col; g.shadowBlur = blur; txt(g, s, x, y, f, col, align, track); g.shadowBlur = 0; txt(g, s, x, y, f, col, align, track); g.restore();
}
function glow(g, x, y, r, col, a = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.35, rgba(col, a * 0.45)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function dot(g, x, y, r, col, a = 1) { glow(g, x, y, r * 4, col, a * 0.8); g.fillStyle = rgba('#FFFFFF', a); g.beginPath(); g.arc(x, y, r * 0.6, 0, TAU); g.fill(); }
// title block: kicker (small caps, Inter) + big Oswald line, slides up
function title(g, t, a, b, big, opt = {}) {
  const { y = 330, size = 96, col = C.white, kick = null, kcol = C.lilac, sub = null, glowc = null } = opt;
  const k = win(t, a, b, 0.35); if (k <= 0) return;
  const e = E.outCubic(lin(t, a, a + 0.5)); const dy = (1 - e) * 36;
  g.save(); g.globalAlpha *= k;
  if (kick) txt(g, kick, W / 2, y - size * 0.95 + dy, IF(30, 700), kcol, 'center', 6);
  const lines = Array.isArray(big) ? big : [big];
  lines.forEach((s, i) => { const yy = y + i * size * 1.08 + dy; if (glowc) glowTxt(g, s, W / 2, yy, OF(size), col, 30); else txt(g, s, W / 2, yy, OF(size), col, 'center', 1); });
  if (sub) txt(g, sub, W / 2, y + (lines.length - 1) * size * 1.08 + size * 0.62 + dy, IF(36, 500), C.dim);
  g.restore();
}
// labelled pointer: line from (x,y) to a label
function callout(g, t, a, x, y, lx, ly, label, sub, col, align = 'left') {
  const k = st(t, a, a + 0.5); if (k <= 0) return;
  g.save(); g.globalAlpha *= k;
  dot(g, x, y, 9, col, 1);
  const e = E.outCubic(lin(t, a, a + 0.6)); const ex = lerp(x, lx, e), ey = lerp(y, ly, e);
  g.strokeStyle = rgba(col, 0.85); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
  const dx = align === 'left' ? 16 : -16;
  g.globalAlpha *= st(t, a + 0.35, a + 0.75);
  txt(g, label, lx + dx, ly + 12, OF(46, 700), col, align, 1.5);
  if (sub) txt(g, sub, lx + dx, ly + 54, IF(30, 500), C.dim, align);
  g.restore();
}
function chip(g, t, a, b, s, y = 1440) {
  const k = win(t, a, b, 0.4); if (k <= 0) return;
  g.save(); g.globalAlpha *= k * 0.95; g.font = IF(26, 500); const w = g.measureText(s).width + 56;
  g.fillStyle = 'rgba(233,236,255,0.08)'; M.rrect(g, W / 2 - w / 2, y - 26, w, 52, 26); g.fill();
  g.strokeStyle = 'rgba(233,236,255,0.25)'; g.lineWidth = 1.5; g.stroke();
  txt(g, s, W / 2, y + 9, IF(26, 500), C.dim); g.restore();
}
function counter(t, a, d, to) { return Math.round(to * E.outCubic(lin(t, a, a + d))); }
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// ------------------------------------------------------------------ melatonin model (clock hours)
const sig = (x) => 1 / (1 + Math.exp(-x));
const x18 = (h) => ((h - 18) % 24 + 24) % 24;          // hours since 18:00
function mel(h, shift = 0, cut = 0) {
  const x = x18(h);
  const on = sig((x - 3.8 - shift) / 0.45), off = 1 - sig((x - 13.0 + cut) / 0.6);
  return 0.04 + 0.96 * on * off * (0.72 + 0.28 * Math.exp(-(((x - 9) / 2.6) ** 2)));
}
const ang = (h) => -Math.PI / 2 + (h / 24) * TAU;        // 24-h dial, midnight on top

// ------------------------------------------------------------------ background
function background(g, t, night = 1) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, C.bg0); gr.addColorStop(0.55, '#0A1033'); gr.addColorStop(1, C.bg1);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // slow lilac haze
  for (let i = 0; i < 3; i++) {
    const x = W * (0.2 + 0.6 * R(i, 3)) + Math.sin(t * 0.13 + i * 2) * 120, y = H * (0.25 + 0.5 * R(i, 4)) + Math.cos(t * 0.1 + i) * 90;
    glow(g, x, y, 520, i === 1 ? C.violet : '#3A4BB8', 0.16 * night);
  }
  if (STARS) { g.save(); g.globalAlpha = 0.75 * night; g.drawImage(STARS, 0, -((t * 6) % H)); g.drawImage(STARS, 0, H - ((t * 6) % H)); g.restore(); }
}

// ------------------------------------------------------------------ the dial
const DC = [540, 900];
function dialFrame(g, t, R0, a = 1, opt = {}) {
  const [cx, cy] = opt.c || DC; const draw = opt.draw ?? 1;
  g.save(); g.globalAlpha *= a;
  g.strokeStyle = 'rgba(233,236,255,0.18)'; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, R0, -Math.PI / 2, -Math.PI / 2 + TAU * draw); g.stroke();
  for (let h = 0; h < 24; h++) {
    if (h / 24 > draw) break;
    const A = ang(h), major = h % 6 === 0, r1 = R0 - (major ? 26 : 14);
    g.strokeStyle = major ? 'rgba(233,236,255,0.8)' : 'rgba(233,236,255,0.35)'; g.lineWidth = major ? 4 : 2;
    g.beginPath(); g.moveTo(cx + Math.cos(A) * R0, cy + Math.sin(A) * R0); g.lineTo(cx + Math.cos(A) * r1, cy + Math.sin(A) * r1); g.stroke();
    if (opt.labels !== false && (major || opt.all)) {
      const rl = R0 - 62; txt(g, `${String(h).padStart(2, '0')}:00`, cx + Math.cos(A) * rl, cy + Math.sin(A) * rl + 12, IF(major ? 32 : 24, major ? 700 : 500), major ? C.white : C.dim);
    }
  }
  g.restore();
}
function sector(g, h0, h1, r0, r1, col, a, c = DC) {
  g.save(); g.globalAlpha *= a; g.fillStyle = rgba(col, 0.9); g.shadowColor = col; g.shadowBlur = 40;
  g.beginPath(); g.arc(c[0], c[1], r1, ang(h0), ang(h1)); g.arc(c[0], c[1], r0, ang(h1), ang(h0), true); g.closePath(); g.fill(); g.restore();
}
function hand(g, h, len, col, w = 8, a = 1, c = DC) {
  const A = ang(h);
  g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = 20;
  g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] + Math.cos(A) * len, c[1] + Math.sin(A) * len); g.stroke();
  g.fillStyle = col; g.beginPath(); g.arc(c[0], c[1], w * 1.4, 0, TAU); g.fill(); g.restore();
}
// melatonin tide: band from r0 outward, thickness ~ mel(h), drawn from 18:00 up to hour hEnd
function tide(g, t, r0, amp, hEnd, a = 1, opt = {}) {
  const { shift = 0, cut = 0, col = C.lilac, c = DC, dashed = false } = opt;
  const span = x18(hEnd); if (span <= 0.02) return;
  const N = 160, pts = [];
  for (let i = 0; i <= N; i++) { const h = 18 + span * i / N; pts.push([h, mel(h, shift, cut)]); }
  g.save(); g.globalAlpha *= a;
  if (!dashed) {
    const gr = g.createRadialGradient(c[0], c[1], r0, c[0], c[1], r0 + amp);
    gr.addColorStop(0, rgba(col, 0.15)); gr.addColorStop(1, rgba(col, 0.85));
    g.fillStyle = gr; g.beginPath();
    pts.forEach(([h, m], i) => { const A = ang(h), r = r0 + amp * m; i ? g.lineTo(c[0] + Math.cos(A) * r, c[1] + Math.sin(A) * r) : g.moveTo(c[0] + Math.cos(A) * r, c[1] + Math.sin(A) * r); });
    for (let i = N; i >= 0; i--) { const A = ang(pts[i][0]); g.lineTo(c[0] + Math.cos(A) * r0, c[1] + Math.sin(A) * r0); }
    g.closePath(); g.fill();
  }
  g.strokeStyle = col; g.lineWidth = dashed ? 4 : 5; g.shadowColor = col; g.shadowBlur = dashed ? 0 : 24; if (dashed) g.setLineDash([14, 12]);
  g.beginPath(); pts.forEach(([h, m], i) => { const A = ang(h), r = r0 + amp * m; i ? g.lineTo(c[0] + Math.cos(A) * r, c[1] + Math.sin(A) * r) : g.moveTo(c[0] + Math.cos(A) * r, c[1] + Math.sin(A) * r); });
  g.stroke(); g.restore();
}
function moon(g, x, y, r, a = 1) {
  g.save(); g.globalAlpha *= a; glow(g, x, y, r * 3.2, C.moon, 0.35);
  // crescent = moon disc minus an offset disc, clipped with even-odd so the night shows through
  g.beginPath(); g.rect(x - r * 2, y - r * 2, r * 4, r * 4); g.arc(x + r * 0.45, y - r * 0.25, r * 0.88, 0, TAU); g.clip('evenodd');
  g.fillStyle = C.moon; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.restore();
}

// ------------------------------------------------------------------ scene 1: hook
function sceneHook(g, t) {
  const draw = E.inOutCubic(lin(t, 0.3, 2.2));
  dialFrame(g, t, 400, 1, { draw });
  const sk = st(t, 2.4, 3.2);
  sector(g, 22, 23, 300, 400, C.amber, sk * (0.75 + 0.25 * Math.sin(t * 4)));
  // a sweeping hand lands on 22:00
  const h = 22 + 0.5 * E.outBack(lin(t, 2.0, 3.1)) - 8 * (1 - E.outCubic(lin(t, 1.0, 3.0)));
  hand(g, h, 330, C.amber, 8, st(t, 1.0, 1.4));
  moon(g, 540, 900, 70, st(t, 0.4, 1.4));
  title(g, t, 0.6, at('hook2') - 0.1, 'ПОЧЕМУ', { y: 300, size: 92, kick: 'ЗАСЫПАЙ ВОВРЕМЯ' });
  title(g, t, 1.2, at('hook2') - 0.1, '22:00 – 23:00 ?', { y: 1460, size: 110, col: C.amber, glowc: true });
  title(g, t, at('hook2'), S.hook[1] + 0.3, ['ЧТО ГОВОРИТ', 'НАУКА'], { y: 270, size: 86, col: C.white });
  if (t > at('hook2')) { const k = st(t, at('hook2'), at('hook2') + 0.5);
    ['103 712', '73 888'].forEach((s, i) => { const a = st(t, at('hook2') + 0.2 + i * 0.3, at('hook2') + 0.6 + i * 0.3) * k;
      g.save(); g.globalAlpha *= a; txt(g, s, 330 + i * 420, 1440, OF(84, 700), C.lilac); txt(g, 'человек под наблюдением', 330 + i * 420, 1490, IF(28, 500), C.dim); g.restore(); }); }
}

// ------------------------------------------------------------------ scene 2: brain, eye, pineal, melatonin
const BR = { x: 560, y: 880, w: 820 };                   // brain.png 550×473, faces left
const bp = (ix, iy) => [BR.x + (ix - 275) * BR.w / 550, BR.y + (iy - 236.5) * BR.w / 550];
const SCN = bp(238, 300), PIN = bp(330, 252), EYE = [150, 1010];
function eye(g, x, y, s, a, open = 1) {
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#F3EFF8'; g.beginPath(); g.ellipse(0, 0, 70, 70, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#4C7BD8'; g.beginPath(); g.arc(-38, 0, 28, 0, TAU); g.fill();
  g.fillStyle = '#0B0F25'; g.beginPath(); g.arc(-42, 0, 13 * open + 6, 0, TAU); g.fill();
  // retina (back of the eye) lights up
  g.strokeStyle = rgba(C.amber, 0.9); g.lineWidth = 8; g.shadowColor = C.amber; g.shadowBlur = 20;
  g.beginPath(); g.arc(0, 0, 64, -0.9, 0.9); g.stroke(); g.restore();
}
function path(g, pts, k, col, w = 6, a = 1) {
  if (k <= 0) return; const n = pts.length - 1, upto = k * n;
  g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = 22;
  g.beginPath(); g.moveTo(...pts[0]);
  for (let i = 1; i <= Math.ceil(upto); i++) { const f = Math.min(1, upto - (i - 1)); g.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); }
  g.stroke(); g.restore();
  const i = Math.min(n - 1, Math.floor(upto)), f = upto - i; if (k < 1) dot(g, lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), 8, col, 1);
}
const bez = (a, c, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const s = i / n; return [(1 - s) ** 2 * a[0] + 2 * (1 - s) * s * c[0] + s * s * b[0], (1 - s) ** 2 * a[1] + 2 * (1 - s) * s * c[1] + s * s * b[1]]; });
const P_EYE = bez([EYE[0] + 60, EYE[1] - 20], [SCN[0] - 120, SCN[1] + 70], SCN);
const P_PIN = bez(SCN, [SCN[0] + 30, SCN[1] - 170], PIN);
function sceneBrain(g, t) {
  const [a, b] = S.brain;
  const z = lerp(0.92, 1.02, E.outCubic(lin(t, a, a + 2.5)));
  const night = st(t, at('pin'), at('pin') + 1.2);
  g.save(); M.zoomAbout(g, z, 540, 900);
  // brain image, slightly darkened as night falls, with a translucent "x-ray" look
  pic(g, 'brain', BR.x, BR.y, BR.w, 0.92 - 0.25 * night);
  g.fillStyle = `rgba(10,16,51,${0.18 + 0.3 * night})`; // tint over brain only via composite
  // SCN
  const ks = st(t, at('scn', 0.45), at('scn', 0.6));
  if (ks > 0) { glow(g, SCN[0], SCN[1], 120, C.amber, 0.5 * ks * (0.8 + 0.2 * Math.sin(t * 6))); miniClock(g, SCN[0], SCN[1], 34, t, ks); }
  callout(g, t, at('scn', 0.5), SCN[0], SCN[1], 170, 1290, 'СУПРАХИАЗМАТИЧЕСКОЕ ЯДРО', 'гипоталамус · главные часы организма', C.amber);
  // eye + light path
  const ke = st(t, at('eye'), at('eye') + 0.5) * (1 - st(t, at('mel'), at('mel') + 0.6));
  if (ke > 0) {
    const ray = st(t, at('eye', 0.05), at('eye', 0.4));
    for (let i = 0; i < 5; i++) { const y0 = 640 + i * 40; g.save(); g.globalAlpha *= ke * ray * (1 - night) * 0.8; g.strokeStyle = rgba(C.amber, 0.7); g.lineWidth = 5; g.setLineDash([24, 18]); g.lineDashOffset = -t * 120;
      g.beginPath(); g.moveTo(-40, y0 - 120); g.lineTo(EYE[0] - 50, EYE[1] - 30 + i * 12); g.stroke(); g.restore(); }
    eye(g, EYE[0], EYE[1], 0.9, ke);
    path(g, P_EYE, lin(t, at('eye', 0.45), at('eye', 0.85)), C.amber, 6, ke);
    g.save(); g.globalAlpha *= ke * st(t, at('eye', 0.3), at('eye', 0.55)); txt(g, 'СЕТЧАТКА', EYE[0] - 30, EYE[1] + 120, OF(38, 700), C.amber, 'left', 1.5); txt(g, 'ловит свет', EYE[0] - 30, EYE[1] + 158, IF(28, 500), C.dim, 'left'); g.restore();
  }
  // SCN -> pineal signal
  path(g, P_PIN, lin(t, at('pin', 0.25), at('pin', 0.5)), C.lilac, 6, 1 - st(t, at('mel', 0.6), at('mel', 0.9)));
  const kp = st(t, at('pin', 0.45), at('pin', 0.6));
  if (kp > 0) { glow(g, PIN[0], PIN[1], 110, C.lilac, 0.6 * kp); pineal(g, PIN[0], PIN[1], 1, kp); }
  callout(g, t, at('pin', 0.55), PIN[0], PIN[1], 880, 520, 'ЭПИФИЗ', 'шишковидная железа', C.lilac, 'right');
  // melatonin particles flow out
  if (t > at('mel', 0.3)) {
    const k = st(t, at('mel', 0.3), at('mel', 0.6));
    for (let i = 0; i < 70; i++) {
      const ph = (t - at('mel', 0.3)) * 0.35 + R(i, 7); const f = ph % 1; const A = R(i, 8) * TAU, r = 30 + f * (260 + 200 * R(i, 9));
      const x = PIN[0] + Math.cos(A) * r, y = PIN[1] + Math.sin(A) * r * 0.85 - f * 60;
      molecule(g, x, y, 7 + 5 * R(i, 10), k * Math.sin(f * Math.PI) * 0.9, A + t);
    }
  }
  g.restore();
  // tint the scene toward night
  if (night > 0) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(120,130,220,${0.35 * night})`; g.fillRect(0, 0, W, H); g.restore(); moon(g, 900, 330, 46, night * (1 - st(t, at('mel', 0.2), at('mel', 0.5)))); }
  title(g, t, at('scn'), at('eye') - 0.05, 'ЧАСЫ В МОЗГЕ', { y: 330, size: 92 });
  title(g, t, at('eye'), at('pin') - 0.05, 'СВЕТ = ДЕНЬ', { y: 330, size: 92, col: C.amber });
  title(g, t, at('pin'), at('mel') - 0.05, 'ТЕМНО = НОЧЬ', { y: 330, size: 92, col: C.lilac });
  title(g, t, at('mel', 0.25), b + 0.4, 'МЕЛАТОНИН', { y: 330, size: 104, col: C.lilac, glowc: true, kick: 'ГОРМОН НОЧИ', kcol: C.white });
  if (t > at('mel', 0.5)) { g.save(); g.globalAlpha *= win(t, at('mel', 0.5), b + 0.4); txt(g, 'C₁₃H₁₆N₂O₂', 540, 1440, IF(40, 700), C.dim); g.restore(); }
}
function miniClock(g, x, y, r, t, a) {
  g.save(); g.globalAlpha *= a; g.strokeStyle = C.white; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 2) * r * 0.75, y + Math.sin(t * 2) * r * 0.75); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 0.3 - 1) * r * 0.5, y + Math.sin(t * 0.3 - 1) * r * 0.5); g.stroke(); g.restore();
}
function pineal(g, x, y, s, a) {   // small pine-cone gland
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(0.5); g.scale(s, s);
  g.fillStyle = '#C9B8FF'; g.beginPath(); g.ellipse(0, 0, 26, 18, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(80,60,160,0.6)'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(i * 9, 0, 9, -1.2, 1.2); g.stroke(); }
  g.restore();
}
function molecule(g, x, y, r, a, rot) {   // melatonin, drawn as a tiny indole + chain
  if (a <= 0.01) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot * 0.3);
  g.strokeStyle = C.lilac; g.lineWidth = Math.max(1.5, r * 0.25); g.shadowColor = C.lilac; g.shadowBlur = 12;
  g.beginPath(); for (let k = 0; k <= 6; k++) { const A = k / 6 * TAU; const px = Math.cos(A) * r, py = Math.sin(A) * r; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
  g.beginPath(); for (let k = 0; k <= 5; k++) { const A = k / 5 * TAU + 0.6; const px = r * 1.7 + Math.cos(A) * r * 0.85, py = Math.sin(A) * r * 0.85; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
  g.beginPath(); g.moveTo(r * 2.4, 0); g.lineTo(r * 3.2, -r * 0.6); g.lineTo(r * 4, 0); g.stroke(); g.restore();
}

// ------------------------------------------------------------------ scene 3: the melatonin dial
function sceneDial(g, t) {
  const [a, b] = S.dial;
  const z = E.outCubic(lin(t, a, a + 0.9));
  dialFrame(g, t, 470, z, { labels: true });
  const hEnd = 18 + 14 * E.inOutSine(lin(t, at('curve', 0.05), at('curve', 0.95)));
  tide(g, t, 230, 170, hEnd, z);
  hand(g, hEnd, 430, C.white, 5, z * (1 - st(t, at('gate', 0.1), at('gate', 0.3))));
  moon(g, 540, 900, 60, z);
  // annotations
  const kOn = st(t, at('curve', 0.15), at('curve', 0.3));
  if (kOn > 0) { const A = ang(21.6); g.save(); g.globalAlpha *= kOn * (1 - st(t, at('gate', 0.3), at('gate', 0.5)));
    txt(g, 'ПОДЪЁМ', 540 + Math.cos(A) * 560 + 40, 900 + Math.sin(A) * 560 - 30, OF(44, 700), C.lilac, 'left', 1.5); txt(g, '≈ 21–22 ч', 540 + Math.cos(A) * 560 + 40, 900 + Math.sin(A) * 560 + 12, IF(30, 500), C.dim, 'left'); g.restore(); }
  const kPk = st(t, at('curve', 0.72), at('curve', 0.85));
  if (kPk > 0) { sector(g, 2, 4, 405, 415, C.lilac, kPk); g.save(); g.globalAlpha *= kPk * (1 - st(t, at('gate', 0.3), at('gate', 0.5)));
    txt(g, 'ПИК', 940, 470, OF(56, 700), C.lilac, 'right', 2); txt(g, '2:00 – 4:00', 940, 520, IF(32, 600), C.white, 'right'); g.restore(); }
  // gate: temperature line + doors opening at 22–23
  const kg = st(t, at('gate'), at('gate', 0.4));
  if (kg > 0) {
    // core body temperature, inner ring, falls in the evening, minimum ~4–5 a.m.
    g.save(); g.globalAlpha *= kg; g.strokeStyle = C.amber; g.lineWidth = 4; g.setLineDash([2, 10]); g.lineCap = 'round';
    g.beginPath(); for (let i = 0; i <= 120; i++) { const h = 18 + 14 * i / 120, x = x18(h); const T = Math.cos((x - 10.5) / 24 * TAU); const r = 205 - 55 * (T * 0.5 + 0.5) * 0.9; const A = ang(h); i ? g.lineTo(540 + Math.cos(A) * r, 900 + Math.sin(A) * r) : g.moveTo(540 + Math.cos(A) * r, 900 + Math.sin(A) * r); } g.stroke();
    txt(g, 'температура тела ↓', 1020, 1440, IF(32, 600), C.amber, 'right'); g.restore();
    const o = E.outBack(lin(t, at('gate', 0.4), at('gate', 0.65)));
    sector(g, 22, 23, 235, 470, C.mint, st(t, at('gate', 0.45), at('gate', 0.7)) * (0.35 + 0.1 * Math.sin(t * 5)));
    sector(g, 21.9, 22.5 - 0.42 * o, 235, 470, C.amber, kg * 0.95); sector(g, 22.5 + 0.42 * o, 23.1, 235, 470, C.amber, kg * 0.95);
    { const k2 = st(t, at('gate', 0.55), at('gate', 0.75)); g.save(); g.globalAlpha *= k2; txt(g, '22:00–23:00', 60, 1440, OF(56, 700), C.mint, 'left'); g.restore(); }
  }
  title(g, t, a + 0.2, at('gate') - 0.05, 'ПРИЛИВ МЕЛАТОНИНА', { y: 290, size: 84, col: C.lilac });
  title(g, t, at('gate', 0.4), b + 0.4, 'ВОРОТА СНА', { y: 290, size: 100, col: C.mint, glowc: true, sub: 'заснуть легче всего' });
}

// ------------------------------------------------------------------ scene 4: light and screens
function lamp(g, x, y, a, on) {
  g.save(); g.globalAlpha *= a;
  g.strokeStyle = 'rgba(233,236,255,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - 60); g.stroke();
  if (on > 0) { const gr = g.createRadialGradient(x, y, 10, x, y + 200, 900); gr.addColorStop(0, rgba(C.amber, 0.55 * on)); gr.addColorStop(1, rgba(C.amber, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 60, y); g.lineTo(x - 760, H); g.lineTo(x + 760, H); g.lineTo(x + 60, y); g.fill(); glow(g, x, y, 160, C.amber, 0.8 * on); }
  g.fillStyle = '#2A3266'; g.beginPath(); g.moveTo(x - 30, y - 60); g.lineTo(x + 30, y - 60); g.lineTo(x + 80, y); g.lineTo(x - 80, y); g.closePath(); g.fill();
  g.fillStyle = on > 0 ? '#FFE3A8' : '#555'; g.beginPath(); g.arc(x, y + 8, 26, 0, Math.PI); g.fill(); g.restore();
}
function phone(g, x, y, s, a, t) {
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(s, s);
  glow(g, 0, 0, 320, C.blue, 0.55);
  g.fillStyle = '#0C1230'; M.rrect(g, -95, -190, 190, 380, 30); g.fill(); g.strokeStyle = 'rgba(233,236,255,0.6)'; g.lineWidth = 4; g.stroke();
  const gr = g.createLinearGradient(0, -170, 0, 170); gr.addColorStop(0, '#7FD9FF'); gr.addColorStop(1, '#2E7BFF');
  g.fillStyle = gr; M.rrect(g, -80, -172, 160, 344, 20); g.fill();
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,0.55)'; M.rrect(g, -60, -130 + i * 70 + ((t * 40) % 70), 120, 44, 10); g.fill(); }
  g.restore();
}
function sceneLight(g, t) {
  const [a, b] = S.light;
  const on = st(t, at('light', 0.2), at('light', 0.45));
  const DC2 = [540, 930];
  const kd = st(t, a, a + 0.6);
  dialFrame(g, t, 360, kd, { c: DC2, labels: true });
  tide(g, t, 170, 140, 8, kd * (1 - 0.65 * on), { c: DC2 });
  // with light: onset later, duration shorter by ~90 min
  if (on > 0) { tide(g, t, 170, 140, 8, on, { c: DC2, shift: 1.1, cut: 0.4, col: C.amber, dashed: true });
    sector(g, 19, 22.4, 150, 160, C.amber, on * 0.9, DC2); }
  lamp(g, 540, 470, kd * (1 - st(t, at('phone'), at('phone', 0.2))), on * (1 - st(t, at('phone'), at('phone', 0.2))));
  // stats
  const s1 = at('gooley', 0.5), s2 = at('gooley', 0.78);
  if (t > s1 - 0.1 && t < at('phone') + 0.3) { const k = clamp(pop(t, s1)) * (1 - st(t, at('phone') - 0.2, at('phone') + 0.2));
    g.save(); g.globalAlpha *= clamp(k); txt(g, `${counter(t, s1, 0.8, 99)}%`, 270, 1400, OF(110, 700), C.amber); txt(g, 'начало мелатонина', 270, 1446, IF(28, 500), C.dim); txt(g, 'сдвигается позже', 270, 1480, IF(28, 500), C.dim); g.restore(); }
  if (t > s2 - 0.1 && t < at('phone') + 0.3) { const k = clamp(pop(t, s2)) * (1 - st(t, at('phone') - 0.2, at('phone') + 0.2));
    g.save(); g.globalAlpha *= clamp(k); txt(g, '−90 мин', 810, 1400, OF(110, 700), C.amber); txt(g, 'выделения', 810, 1446, IF(28, 500), C.dim); txt(g, 'мелатонина', 810, 1480, IF(28, 500), C.dim); g.restore(); }
  chip(g, t, at('gooley', 0.1), at('phone'), 'Gooley et al., J Clin Endocrinol Metab, 2011 · 116 человек', 1540);
  // phone: the inner clock shifts later
  const kp = st(t, at('phone'), at('phone', 0.25));
  if (kp > 0) {
    phone(g, 860, 560, 0.75, kp * (1 - st(t, b - 0.5, b)), t);
    const sh = E.inOutCubic(lin(t, at('phone', 0.45), at('phone', 0.85)));
    hand(g, 22 + sh * 1.3, 300, C.blue, 8, kp, DC2);
    hand(g, 22, 300, 'rgba(233,236,255,0.35)', 4, kp * sh, DC2);
    if (sh > 0) { g.save(); g.globalAlpha *= kp; g.strokeStyle = C.blue; g.lineWidth = 6; g.beginPath(); g.arc(DC2[0], DC2[1], 330, ang(22), ang(22 + sh * 1.3)); g.stroke(); g.restore(); }
    title(g, t, at('phone', 0.5), b + 0.4, 'ЧАСЫ УХОДЯТ ПОЗЖЕ', { y: 1420, size: 76, col: C.blue });
    chip(g, t, at('phone', 0.3), b + 0.4, 'Chang et al., PNAS, 2015', 1500);
  }
  title(g, t, a + 0.1, at('gooley', 0.45), 'СВЕТ ГАСИТ МЕЛАТОНИН', { y: 300, size: 80, col: C.amber, kick: 'ЯРКИЙ СВЕТ ВЕЧЕРОМ', kcol: C.white });
  title(g, t, at('phone') + 0.1, b + 0.4, 'ЭКРАН ПЕРЕД СНОМ', { y: 300, size: 84, col: C.blue });
}

// ------------------------------------------------------------------ scene 5: deep sleep / hypnogram
const HYP = (() => {   // minutes from 23:00, stage 0 wake, 1 REM, 2 N1, 3 N2, 4 N3
  const seq = [[5, 0], [5, 2], [15, 3], [45, 4], [10, 3], [10, 1], [3, 2], [20, 3], [35, 4], [15, 3], [17, 1], [35, 3], [15, 4], [15, 3], [25, 1], [55, 3], [35, 1], [45, 3], [30, 1], [15, 0], [30, 0]];
  let m = 0; return seq.map(([d, s]) => { const o = [m, m + d, s]; m += d; return o; });
})();
function sceneDeep(g, t) {
  const [a, b] = S.deep;
  const X0 = 150, X1 = 960, Y0 = 600, DY = 95, k = st(t, a, a + 0.6);
  const prog = E.inOutSine(lin(t, at('deep', 0.05), at('deep', 0.75)));
  const xm = (m) => X0 + (X1 - X0) * m / 480;
  const ys = (s) => Y0 + [0, 1, 2, 3, 4][s] * DY;
  g.save(); g.globalAlpha *= k * (1 - st(t, at('short', 0.05), at('short', 0.25)));
  ['БОДРСТВ.', 'REM', 'N1', 'N2', 'ГЛУБОКИЙ'].forEach((s, i) => { txt(g, s, X0 - 20, ys(i) + 10, IF(24, 600), i === 4 ? C.lilac : C.dim, 'right');
    g.strokeStyle = 'rgba(233,236,255,0.08)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X0, ys(i)); g.lineTo(X1, ys(i)); g.stroke(); });
  for (let h = 0; h <= 8; h += 2) txt(g, `${String((23 + h) % 24).padStart(2, '0')}:00`, xm(h * 60), ys(4) + 70, IF(26, 600), C.dim);
  // deep-sleep blocks
  HYP.forEach(([m0, m1, s]) => { if (s !== 4) return; const f = clamp((prog * 480 - m0) / (m1 - m0)); if (f <= 0) return;
    const gr = g.createLinearGradient(0, ys(3), 0, ys(4) + 30); gr.addColorStop(0, rgba(C.violet, 0.15)); gr.addColorStop(1, rgba(C.lilac, 0.75));
    g.fillStyle = gr; g.fillRect(xm(m0), ys(3) + 10, (xm(m1) - xm(m0)) * f, ys(4) - ys(3) + 10); });
  // the stepped line
  g.strokeStyle = C.white; g.lineWidth = 5; g.lineJoin = 'round'; g.shadowColor = C.lilac; g.shadowBlur = 16; g.beginPath();
  let first = true;
  for (const [m0, m1, s] of HYP) { if (m0 > prog * 480) break; const e = Math.min(m1, prog * 480);
    if (first) { g.moveTo(xm(m0), ys(s)); first = false; } else g.lineTo(xm(m0), ys(s)); g.lineTo(xm(e), ys(s)); }
  g.stroke(); g.shadowBlur = 0;
  // first-half bracket
  const kb = st(t, at('deep', 0.6), at('deep', 0.8));
  if (kb > 0) { g.globalAlpha *= 1; g.strokeStyle = rgba(C.lilac, kb); g.lineWidth = 4; g.beginPath(); g.moveTo(xm(20), 545); g.lineTo(xm(20), 525); g.lineTo(xm(200), 525); g.lineTo(xm(200), 545); g.stroke();
    g.save(); g.globalAlpha *= kb; txt(g, 'ПЕРВЫЕ 3 ЧАСА', xm(110), 505, OF(40, 700), C.lilac, 'center', 1.5); g.restore(); }
  // growth hormone pulse
  const kg = st(t, at('gh', 0.1), at('gh', 0.35));
  if (kg > 0) { const pr = lin(t, at('gh', 0.1), at('gh', 0.6));
    g.save(); g.globalAlpha *= kg; g.strokeStyle = C.amber; g.lineWidth = 5; g.shadowColor = C.amber; g.shadowBlur = 20; g.beginPath();
    for (let i = 0; i <= 200 * pr; i++) { const m = i / 200 * 480; const v = 0.08 + 0.9 * Math.exp(-(((m - 60) / 28) ** 2)) + 0.25 * Math.exp(-(((m - 160) / 25) ** 2)) + 0.1 * Math.exp(-(((m - 270) / 30) ** 2));
      const x = xm(m), y = 1420 - v * 210; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.shadowBlur = 0;
    txt(g, 'ГОРМОН РОСТА', xm(60) + 70, 1240, OF(46, 700), C.amber, 'left', 1.5); txt(g, 'главный выброс — в первом глубоком сне', xm(60) + 70, 1282, IF(28, 500), C.dim, 'left'); g.restore(); }
  g.restore();
  // 8 h vs 5 h
  const ks = st(t, at('short', 0.1), at('short', 0.3));
  if (ks > 0) {
    const bar = (y, h0, h1, col, lab, f) => { const xa = 160, sc = 760 / 10; const x0 = xa + ((h0 - 21 + 24) % 24) * sc, x1 = x0 + ((h1 - h0 + 24) % 24) * sc * f;
      g.fillStyle = rgba(col, 0.85); M.rrect(g, x0, y, Math.max(0, x1 - x0), 90, 45); g.fill();
      txt(g, lab, x1 + 20, y + 62, OF(64, 700), col, 'left'); };
    g.save(); g.globalAlpha *= ks;
    for (let h = 21; h <= 31; h++) { const x = 160 + (h - 21) * 76; txt(g, `${h % 24}`, x, 1270, IF(26, 600), C.dim); g.fillStyle = 'rgba(233,236,255,0.25)'; g.fillRect(x - 1, 1200, 2, 30); }
    bar(820, 23, 7, C.mint, '8 ч', E.outCubic(lin(t, at('short', 0.2), at('short', 0.5))));
    bar(1020, 2, 7, C.red, '5 ч', E.outCubic(lin(t, at('short', 0.6), at('short', 0.85))));
    txt(g, 'ОТБОЙ В 23:00', 160, 800, IF(30, 700), C.mint, 'left'); txt(g, 'ОТБОЙ В 2:00', 160, 1000, IF(30, 700), C.red, 'left');
    alarm(g, 160 + 10 * 76, 1130, ks, t, at('short', 0.55));
    g.restore();
  }
  title(g, t, a + 0.1, at('gh') - 0.05, 'ГЛУБОКИЙ СОН', { y: 330, size: 96, col: C.lilac, kick: 'ВТОРАЯ ПРИЧИНА', kcol: C.white });
  title(g, t, at('gh'), at('short') - 0.05, 'ТЕЛО ВОССТАНАВЛИВАЕТСЯ', { y: 330, size: 74, col: C.amber });
  title(g, t, at('short'), b + 0.4, 'БУДИЛЬНИК НЕ ЖДЁТ', { y: 330, size: 86, col: C.white });
}
function alarm(g, x, y, a, t, t0) {
  const sh = t > t0 ? Math.sin(t * 60) * 6 * Math.exp(-(t - t0) * 1.2) : 0;
  g.save(); g.globalAlpha *= a; g.translate(x + sh, y);
  g.fillStyle = C.red; [-1, 1].forEach((s) => { g.beginPath(); g.arc(s * 34, -40, 20, Math.PI, TAU); g.fill(); });
  g.fillStyle = '#1A2250'; g.strokeStyle = C.white; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill(); g.stroke();
  g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -30); g.moveTo(0, 0); g.lineTo(20, 8); g.stroke(); g.restore();
}

// ------------------------------------------------------------------ scene 6: the UK Biobank result
function band(g, x, y, s, a, t) {   // wrist band with a sensor
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#2B3577'; M.rrect(g, -210, -50, 420, 100, 50); g.fill();
  g.fillStyle = '#0C1230'; M.rrect(g, -90, -80, 180, 160, 36); g.fill(); g.strokeStyle = C.white; g.lineWidth = 5; g.stroke();
  g.strokeStyle = C.mint; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i <= 40; i++) { const xx = -60 + i * 3, yy = Math.sin(i * 0.6 + t * 6) * 14 * Math.exp(-(((i - 20) / 10) ** 2)); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); g.restore();
}
function sceneProof(g, t) {
  const [a, b] = S.proof;
  const k1 = st(t, a, a + 0.5) * (1 - st(t, at('best') - 0.3, at('best') + 0.2));
  if (k1 > 0) {
    band(g, 540, 820, 1.25, k1, t);
    g.save(); g.globalAlpha *= k1;
    txt(g, fmt(counter(t, at('proof', 0.3), 1.6, 103712)), 540, 1110, OF(150, 700), C.white);
    txt(g, 'человек носили датчик сна', 540, 1170, IF(36, 500), C.dim);
    const k2 = st(t, at('proof', 0.8), at('proof', 0.95));
    g.globalAlpha *= 1; g.save(); g.globalAlpha *= k2; txt(g, '≈ 6 ЛЕТ НАБЛЮДЕНИЯ', 540, 1290, OF(60, 700), C.lilac, 'center', 2); g.restore();
    g.restore();
  }
  const kc = st(t, at('best') - 0.2, at('best') + 0.3);
  if (kc > 0) {
    // risk vs sleep onset (fully adjusted HR, ref 22:00–22:59)
    const bars = [['до 22:00', 1.24, at('early', 0.3), C.red], ['22–23', 1.0, at('best', 0.3), C.mint], ['23–24', 1.12, at('late', 0.05), C.amber], ['после 24', 1.25, at('late', 0.2), C.red]];
    const base = 1300, X = [195, 425, 655, 885], sc = 2000;
    g.save(); g.globalAlpha *= kc;
    g.strokeStyle = 'rgba(233,236,255,0.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(100, base); g.lineTo(980, base); g.stroke();
    bars.forEach(([lab, hr, t0, col], i) => {
      const e = E.outBack(lin(t, t0, t0 + 0.6)); const h = (120 + (hr - 1) * sc) * e;
      if (t > t0) { const gr = g.createLinearGradient(0, base - h, 0, base); gr.addColorStop(0, col); gr.addColorStop(1, rgba(col, 0.25));
        g.fillStyle = gr; M.rrect(g, X[i] - 80, base - h, 160, h, 18); g.fill();
        g.save(); g.globalAlpha *= st(t, t0 + 0.3, t0 + 0.6); txt(g, hr === 1 ? 'МИНИМУМ' : `+${Math.round((hr - 1) * 100)}%`, X[i], base - h - 24, OF(hr === 1 ? 40 : 58, 700), col); g.restore(); }
      txt(g, lab, X[i], base + 50, IF(30, 700), i === 1 ? C.mint : C.dim);
    });
    txt(g, 'засыпание', 540, base + 100, IF(28, 500), C.dim);
    // heart (BioRender) above the minimum bar
    const hb = 1 + 0.05 * Math.max(0, Math.sin(t * TAU * 1.2)) ** 6;
    pic(g, 'heart', 540, 620, 250 * hb, st(t, at('best'), at('best') + 0.6));
    g.restore();
    chip(g, t, at('best', 0.2), b + 0.4, 'Nikbakhtian et al., Eur Heart J Digit Health, 2021 · UK Biobank', 1460);
    chip(g, t, at('early', 0.5), b + 0.4, 'наблюдение: это связь, а не доказанная причина', 1525);
  }
  title(g, t, a + 0.1, at('best') - 0.2, 'ДОКАЗАТЕЛЬСТВА', { y: 330, size: 96, kick: 'UK BIOBANK · ВЕЛИКОБРИТАНИЯ', kcol: C.lilac });
  title(g, t, at('best') - 0.1, b + 0.4, 'РИСК БОЛЕЗНЕЙ СЕРДЦА', { y: 330, size: 76, col: C.white });
}

// ------------------------------------------------------------------ scene 7: mood (owls)
function owl(g, x, y, s, a, t) {
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#3B3F86'; g.beginPath(); g.ellipse(0, 40, 120, 150, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(-110, -60); g.lineTo(-80, -150); g.lineTo(-30, -90); g.lineTo(30, -90); g.lineTo(80, -150); g.lineTo(110, -60); g.fill();
  g.fillStyle = '#6E73C9'; g.beginPath(); g.ellipse(0, 80, 75, 95, 0, 0, TAU); g.fill();
  const bl = Math.max(0, Math.sin(t * 1.3)) ** 40;
  [-48, 48].forEach((dx) => { g.fillStyle = '#F4F5FF'; g.beginPath(); g.arc(dx, -30, 42, 0, TAU); g.fill(); g.fillStyle = C.amber; g.beginPath(); g.ellipse(dx, -30, 22, 22 * (1 - bl), 0, 0, TAU); g.fill();
    g.fillStyle = '#0A0E2A'; g.beginPath(); g.ellipse(dx, -30, 10, 10 * (1 - bl), 0, 0, TAU); g.fill(); });
  g.fillStyle = C.amber; g.beginPath(); g.moveTo(-12, 10); g.lineTo(12, 10); g.lineTo(0, 34); g.fill(); g.restore();
}
function sceneMood(g, t) {
  const [a, b] = S.mood;
  const k = st(t, a, a + 0.5);
  owl(g, 540, 900, 1.25, k, t);
  // 01:00 clock above
  g.save(); g.globalAlpha *= k; txt(g, fmt(counter(t, at('mood', 0.05), 1.2, 73888)), 540, 560, OF(120, 700), C.white); txt(g, 'человек', 540, 610, IF(34, 500), C.dim); g.restore();
  const ka = st(t, at('mood', 0.3), at('mood', 0.42));
  if (ka > 0) { g.save(); g.globalAlpha *= ka; g.fillStyle = 'rgba(79,195,255,0.12)'; M.rrect(g, 300, 1120, 480, 80, 40); g.fill(); txt(g, 'отбой после 01:00', 540, 1173, OF(44, 600), C.blue, 'center', 1); g.restore(); }
  [['ДЕПРЕССИЯ', at('mood', 0.5), 290], ['ТРЕВОЖНОСТЬ', at('mood', 0.62), 790]].forEach(([s, t0, x]) => {
    const p = pop(t, t0); if (p <= 0) return; g.save(); g.globalAlpha *= clamp(p) * (1 - st(t, b - 0.4, b)); g.translate(x, 1330); g.scale(p, p);
    txt(g, '↑', 0, -10, OF(90, 700), C.red); txt(g, s, 0, 60, OF(50, 700), C.red, 'center', 1.5); g.restore(); });
  const ko = st(t, at('mood', 0.78), at('mood', 0.9));
  if (ko > 0) title(g, t, at('mood', 0.78), b + 0.4, 'ДАЖЕ У «СОВ»', { y: 1470, size: 76, col: C.amber });
  chip(g, t, at('mood', 0.2), b + 0.4, 'Lok et al., Psychiatry Research, 2024 · UK Biobank', 1535);
  title(g, t, a + 0.1, b + 0.4, 'И НАСТРОЕНИЕ', { y: 330, size: 96, kick: 'ЕЩЁ ОДНО ИССЛЕДОВАНИЕ', kcol: C.lilac });
}

// ------------------------------------------------------------------ scene 8: harms
function battery(g, x, y, a, t) {
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.strokeStyle = C.white; g.lineWidth = 7; M.rrect(g, -80, -40, 150, 80, 14); g.stroke(); g.fillStyle = C.white; g.fillRect(74, -16, 14, 32);
  g.fillStyle = (Math.sin(t * 5) > 0) ? C.red : rgba(C.red, 0.4); M.rrect(g, -68, -28, 30, 56, 6); g.fill(); g.restore();
}
function glucose(g, x, y, a, t) {
  g.save(); g.globalAlpha *= a; g.translate(x, y);
  g.fillStyle = C.red; g.beginPath(); g.moveTo(0, -70); g.bezierCurveTo(48, -10, 50, 20, 50, 30); g.arc(0, 30, 50, 0, Math.PI); g.bezierCurveTo(-50, 20, -48, -10, 0, -70); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)'; [[-40, 40], [60, -40], [70, 30]].forEach(([dx, dy], i) => { const b = Math.sin(t * 2 + i) * 6; g.save(); g.translate(dx + 40, dy + b); g.rotate(0.3 * i); g.fillRect(-12, -12, 24, 24); g.restore(); });
  g.restore();
}
function sceneHarm(g, t) {
  const [a, b] = S.harm;
  const cards = [['СЕРДЦЕ И СОСУДЫ', 'heart'], ['НАСТРОЕНИЕ', 'brain'], ['ОБМЕН ВЕЩЕСТВ', 'glu'], ['НЕДОСЫП', 'bat']];
  cards.forEach(([lab, ic], i) => {
    const t0 = at('harm', HCARD[i]); const p = pop(t, t0); if (p <= 0) return;
    const x = i % 2 ? 790 : 290, y = 760 + Math.floor(i / 2) * 470;
    g.save(); g.globalAlpha *= clamp(p) * (1 - st(t, b - 0.4, b)); g.translate(x, y); g.scale(p, p);
    g.fillStyle = 'rgba(233,236,255,0.07)'; M.rrect(g, -230, -200, 460, 410, 40); g.fill(); g.strokeStyle = rgba(C.red, 0.5); g.lineWidth = 3; g.stroke();
    if (ic === 'heart') pic(g, 'heart', 0, -40, 200, 1); else if (ic === 'brain') { pic(g, 'brain', 0, -40, 280, 1); g.save(); g.globalCompositeOperation = 'source-atop'; g.restore(); }
    else if (ic === 'glu') glucose(g, 0, -40, 1, t); else battery(g, 0, -40, 1, t);
    txt(g, lab, 0, 150, OF(44, 700), C.white, 'center', 1.5); g.restore();
  });
  title(g, t, a + 0.1, b + 0.4, 'ЧЕМ ВРЕДЕН', { y: 300, size: 92, col: C.red, kick: 'ПОЗДНИЙ ОТБОЙ', kcol: C.white });
}

// ------------------------------------------------------------------ scene 9: tips
function sun(g, x, y, r, a, t) {
  g.save(); g.globalAlpha *= a; glow(g, x, y, r * 3, C.amber, 0.5); g.fillStyle = '#FFD27A'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.strokeStyle = '#FFD27A'; g.lineWidth = 7; g.lineCap = 'round';
  for (let i = 0; i < 10; i++) { const A = i / 10 * TAU + t * 0.4; g.beginPath(); g.moveTo(x + Math.cos(A) * r * 1.35, y + Math.sin(A) * r * 1.35); g.lineTo(x + Math.cos(A) * r * 1.7, y + Math.sin(A) * r * 1.7); g.stroke(); }
  g.restore();
}
function sceneTips(g, t) {
  const [a, b] = S.tips;
  const rows = [
    [at('tips', 0.08), 'ЗА ЧАС ДО СНА', 'приглушённый тёплый свет', (y, k) => { glow(g, 220, y, 90, C.amber, 0.6 * k); g.fillStyle = '#FFE3A8'; g.globalAlpha *= k; g.beginPath(); g.arc(220, y, 34, 0, TAU); g.fill(); }],
    [at('tips', 0.45), 'БЕЗ ТЕЛЕФОНА', 'экран — в другую комнату', (y, k) => { phone(g, 220, y, 0.32, k, t); g.save(); g.globalAlpha *= k; g.strokeStyle = C.red; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(160, y - 70); g.lineTo(280, y + 70); g.stroke(); g.restore(); }],
    [at('tips', 0.8), 'УТРОМ — СОЛНЦЕ', 'свет заводит часы на день', (y, k) => sun(g, 220, y, 38, k, t)],
  ];
  rows.forEach(([t0, h, s, icon], i) => {
    const k = st(t, t0, t0 + 0.4) * (1 - st(t, b - 0.4, b)); if (k <= 0) return; const y = 680 + i * 300, dx = (1 - E.outCubic(lin(t, t0, t0 + 0.5))) * 80;
    g.save(); g.translate(dx, 0); icon(y, k); g.globalAlpha *= k; txt(g, h, 350, y - 6, OF(60, 700), C.white, 'left', 1.5); txt(g, s, 350, y + 42, IF(32, 500), C.dim, 'left'); g.restore();
  });
  title(g, t, a + 0.1, b + 0.4, 'ПРАВИЛО ПРОСТОЕ', { y: 330, size: 92, col: C.mint });
}

// ------------------------------------------------------------------ scene 10: end
function sceneEnd(g, t) {
  const [a] = S.end;
  const k = st(t, a, a + 0.8);
  dialFrame(g, t, 420, k, { labels: true });
  tide(g, t, 210, 150, 18 + 14 * E.inOutSine(lin(t, a, a + 3)), k * 0.85);
  sector(g, 22, 23, 300, 420, C.amber, k * (0.7 + 0.3 * Math.sin(t * 3)));
  moon(g, 540, 900, 64, k);
  title(g, t, a + 0.3, DURATION + 1, 'ЗАСЫПАЙ', { y: 300, size: 100, kick: 'ЛУЧШЕЕ ОКНО', kcol: C.lilac });
  title(g, t, a + 0.8, DURATION + 1, 'С 22 ДО 23', { y: 1450, size: 130, col: C.amber, glowc: true });
}

// ------------------------------------------------------------------ captions (the film is text-only)
// One caption per beat in a soft card under the picture; numbers glow amber. Wraps to two lines.
function captions(g, t) {
  const s = SUBS.find(([a, b]) => t >= a - 0.1 && t < b + 0.25); if (!s) return;
  const [a, b, str] = s; const k = st(t, a - 0.1, a + 0.25) * (1 - st(t, b - 0.05, b + 0.25));
  const F = IF(43, 700), LH = 58, MAXW = 960;
  g.save(); g.font = F;
  const words = str.split(' '), rows = [[]]; let w = 0; const sp = g.measureText(' ').width;
  for (const wd of words) { const ww = g.measureText(wd).width; if (rows[rows.length - 1].length && w + sp + ww > MAXW) { rows.push([]); w = 0; } w += (rows[rows.length - 1].length ? sp : 0) + ww; rows[rows.length - 1].push(wd); }
  const widths = rows.map((r) => g.measureText(r.join(' ')).width), bw = Math.max(...widths) + 72, bh = rows.length * LH + 40;
  const y0 = 1572 + (1 - E.outCubic(clamp((t - a + 0.1) / 0.45))) * 24;
  g.globalAlpha *= k;
  g.fillStyle = 'rgba(8,11,40,0.72)'; M.rrect(g, W / 2 - bw / 2, y0, bw, bh, 26); g.fill();
  g.strokeStyle = 'rgba(185,166,255,0.35)'; g.lineWidth = 2; g.stroke();
  rows.forEach((r, i) => {
    let x = W / 2 - widths[i] / 2; const y = y0 + 20 + LH * i + 46;
    r.forEach((wd) => { const hot = /\d/.test(wd); g.fillStyle = hot ? C.amber : C.white; if (hot) { g.shadowColor = C.amber; g.shadowBlur = 14; } g.textAlign = 'left'; g.fillText(wd, x, y); g.shadowBlur = 0; x += g.measureText(wd).width + sp; });
  });
  g.restore();
}

// ------------------------------------------------------------------ cover
function drawCover(g) {
  // laconic: one word, one clock, one time window. Everything inside the profile-grid crop (y 240–1680).
  background(g, 0, 1);
  const c = [540, 930];
  dialFrame(g, 0, 380, 1, { c, labels: false });
  tide(g, 0, 190, 130, 8, 0.75, { c });
  sector(g, 22, 23, 250, 380, C.amber, 1, c);
  glow(g, 540, 930, 260, C.violet, 0.25);
  moon(g, 540, 930, 78, 1);
  ['00', '06', '12', '18'].forEach((h, i) => { const A = ang(i * 6), r = 318; txt(g, h, c[0] + Math.cos(A) * r, c[1] + Math.sin(A) * r + 12, IF(34, 700), C.dim); });
  txt(g, 'ПРАВИЛО СНА', 540, 330, IF(34, 700), C.lilac, 'center', 10);
  glowTxt(g, 'ЗАСЫПАЙ', 540, 470, OF(150, 700), C.white, 22, 'center', 4);
  glowTxt(g, 'С 22 ДО 23', 540, 1480, OF(160, 700), C.amber, 34, 'center', 2);
  txt(g, 'и вот почему', 540, 1570, IF(40, 600), C.white);
}

// ------------------------------------------------------------------ film
const ORDER = [['hook', sceneHook], ['brain', sceneBrain], ['dial', sceneDial], ['light', sceneLight], ['deep', sceneDeep], ['proof', sceneProof], ['mood', sceneMood], ['harm', sceneHarm], ['tips', sceneTips], ['end', sceneEnd]];
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
M.film({
  fonts: [OF(80, 700), OF(60, 500), IF(40, 700), IF(40, 500)],
  hits: HITS,
  samples: () => 3,
  images: { brain: 'assets/br/brain.png', heart: 'assets/br/heart.png' },
  async init(ctx, img) {
    IMG = img;
    await Promise.all([OF(80, 700), OF(60, 500), OF(60, 600), IF(40, 700), IF(40, 500), IF(40, 600)].map((f) => document.fonts.load(f, 'ЖжЁё—«»↑')));
    STARS = mk(W, H); const sc = STARS.getContext('2d'); const rnd = M.mulberry32(11);
    for (let i = 0; i < 260; i++) { const r = rnd() ** 3 * 2.4 + 0.5; sc.fillStyle = `rgba(233,236,255,${0.25 + rnd() * 0.6})`; sc.beginPath(); sc.arc(rnd() * W, rnd() * H, r, 0, TAU); sc.fill(); }
    BLOOM = mk(W / 4, H / 4);
    GRAIN = mk(512, 512); const gc = GRAIN.getContext('2d'); const id = gc.createImageData(512, 512); const r2 = M.mulberry32(7);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r2() - 0.5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    gc.putImageData(id, 0, 0);
  },
  draw(g, u, t) {
    if (COVER) { drawCover(g); return; }
    background(g, t);
    // scenes cross-dissolve with a gentle push (no hard cuts)
    for (const [k, fn] of ORDER) {
      const [a, b] = S[k]; if (t < a - 0.45 || t > b + 0.45) continue;
      const ain = st(t, a - 0.45, a + 0.45), aout = 1 - st(t, b - 0.45, b + 0.45); const al = Math.min(ain, aout); if (al <= 0) continue;
      g.save(); g.globalAlpha = al; const s = 1 + 0.04 * (1 - ain) - 0.03 * (1 - aout); M.zoomAbout(g, s, 540, 960); fn(g, t); g.restore();
    }
    captions(g, t);
    const fb = st(t, DURATION - 1.0, DURATION); if (fb > 0) { g.fillStyle = `rgba(4,6,26,${fb})`; g.fillRect(0, 0, W, H); }
  },
  post(g, u, t) {
    const b = BLOOM.getContext('2d'); b.clearRect(0, 0, BLOOM.width, BLOOM.height); b.filter = 'blur(6px)'; b.drawImage(g.canvas, 0, 0, BLOOM.width, BLOOM.height); b.filter = 'none';
    g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.4; g.drawImage(BLOOM, 0, 0, W, H); g.restore();
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.33, W / 2, H / 2, H * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,10,0.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (GRAIN) { const fr = Math.floor(t * 60); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.06; const ox = -Math.floor(R(fr, 111) * 512), oy = -Math.floor(R(fr, 112) * 512); for (let x = ox; x < W; x += 512) for (let y = oy; y < H; y += 512) g.drawImage(GRAIN, x, y); g.restore(); }
    // watermark on every frame
    g.save(); g.font = IF(36, 700); const wm = '@aigerim.bioteacher', ww = g.measureText(wm).width;
    g.fillStyle = 'rgba(10,14,42,0.6)'; M.rrect(g, W / 2 - ww / 2 - 44, 124, ww + 80, 58, 29); g.fill();
    g.strokeStyle = 'rgba(185,166,255,0.5)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = C.lilac; g.beginPath(); g.arc(W / 2 - ww / 2 - 16, 153, 7, 0, TAU); g.fill();
    txt(g, wm, W / 2 - ww / 2 + 4, 166, IF(36, 700), C.white, 'left'); g.restore();
  },
});
