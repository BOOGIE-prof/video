// «Вырвешь седой волос — вырастет больше?» — style «Макро-микроскоп». Pure function of time: window.seek(t) paints frame t.
// Macro shot (shallow depth of field) of tweezers plucking a grey hair -> rewind into the scalp -> H&E-style skin
// section x40 -> hair bulb x400 (melanocytes give melanin; grey bulb has none; stem-cell reserve runs out with age)
// -> time-lapse: one hair regrows, grey again -> МИФ -> ageing greys other follicles -> plucking harms the follicle,
// cut instead -> end card -> loop. Follicle anatomy follows BioRender's "Hair Follicle Anatomy" template.
import * as M from './lib/motion.js';
const { W, H, E, clamp, lerp, TAU, hash01 } = M;

const COVER = new URLSearchParams(location.search).has('cover');
const DF = (s) => `800 ${Math.round(s)}px Unbounded`;
const UF = (s, w = 700) => `${w} ${Math.round(s)}px Inter`;
const C = { slide: '#F4ECE5', ink: '#1E1A1A', red: '#D93A3A', gray: '#6E6662', white: '#FFFDFB' };
const DEG = Math.PI / 180;
const st = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const lin = (t, a, b) => clamp((t - a) / (b - a));
const bump = (t, c, w) => { const x = (t - c) / w; return Math.abs(x) >= 1 ? 0 : Math.cos((x * Math.PI) / 2) ** 2; };
const R = (i, s = 1) => hash01(i, s);

// ------------------------------------------------------------------ hits (seconds -> beats)
const HITS_S = [
  [0.7, 'pluck', 'thud', { pitch: 220, to: 110 }], [0.75, 'caption', 'tick'], [2.5, 'caption', 'tick'], [3.4, 'stamp', 'thud', { pitch: 90, to: 50 }],
  [4.6, 'rewind', 'whoosh', { len: 0.8, from: 3800, to: 400 }], [6.6, 'focus', 'sub', { len: 0.6 }],
  [6.9, 'label', 'click'], [7.3, 'label', 'click'], [7.7, 'label', 'click'], [8.2, 'pull', 'whoosh', { len: 1.4, from: 400, to: 1600 }],
  [10.4, 'caption', 'tick'], [12.6, 'caption', 'tick'], [12.8, 'check', 'bell', { pitch: 'E6' }], [13.1, 'check', 'bell', { pitch: 'A6' }],
  [15.0, 'objective', 'whoosh', { len: 0.6, from: 2400, to: 600 }], [15.5, 'label', 'click'], [16.2, 'label', 'click'], [16.9, 'label', 'click'],
  [18.2, 'caption', 'tick'], [20.0, 'pan', 'whoosh', { len: 0.8, from: 600, to: 1600 }], [21.2, 'caption', 'tick'], [21.4, 'label', 'click'],
  [23.0, 'caption', 'tick'], [23.6, 'up', 'whoosh', { len: 0.8, from: 500, to: 1400 }], [24.8, 'label', 'click'], [25.2, 'caption', 'tick'],
  [27.0, 'objective', 'whoosh', { len: 0.6, from: 600, to: 2400 }], [27.4, 'caption', 'tick'], [29.8, 'caption', 'tick'], [30.6, 'label', 'click'],
  [33.0, 'МИФ', 'impact'],
  [35.0, 'zoom out', 'whoosh', { len: 0.8, from: 1600, to: 500 }], [35.4, 'caption', 'tick'], [38.4, 'caption', 'tick'],
  [41.0, 'zoom in', 'whoosh', { len: 0.8, from: 500, to: 1600 }], [41.4, 'caption', 'tick'],
  [41.9, 'pluck', 'pop', { pitch: 'C5', to: 'G4' }], [42.6, 'pluck', 'pop', { pitch: 'C5', to: 'G4' }], [43.3, 'pluck', 'pop', { pitch: 'C5', to: 'G4' }],
  [43.5, 'label', 'click'], [44.85, 'reset', 'click'], [45.3, 'snip', 'click'], [45.33, 'snip', 'tick'], [45.4, 'caption', 'tick'],
  [48.5, 'end card', 'impact'], [49.6, 'nick', 'bell', { pitch: 'A5' }], [54.0, 'loop', 'tick'],
];
const HITS = HITS_S.map(([s, ...r]) => [s * 2, ...r]);

// ------------------------------------------------------------------ helpers
function pathCR(g, pts, closed = true) {
  const n = pts.length;
  g.moveTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % n];
    const p0 = closed || i > 0 ? pts[(i - 1 + n) % n] : p1;
    const p3 = closed || i + 2 < n ? pts[(i + 2) % n] : p2;
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) g.closePath();
}
function cutPoly(pts, L) {   // the first L px of a polyline
  const out = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d >= L) { const k = (L - acc) / d; out.push([lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]); return out; }
    acc += d; out.push(pts[i]);
  }
  return out;
}
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function txt(g, s, x, y, f, col, align = 'left', track = 0) {
  g.font = f; g.fillStyle = col; g.textAlign = align; g.letterSpacing = `${track}px`; g.fillText(s, x, y); g.letterSpacing = '0px'; g.textAlign = 'left';
}
const mkCanvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const yearWord = (n) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'ГОД' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'ГОДА' : 'ЛЕТ'; };

// ------------------------------------------------------------------ macro shot (prerendered depth layers)
const yS = (x) => 1400 + ((x - 540) / 540) ** 2 * 70;   // scalp surface
let MACRO = null, SEC = null, GRAIN = null;
function strandPts(x0, lean, curl, seed) {
  const pts = [[x0, yS(x0) + 12]]; let x = x0, y = yS(x0) + 12, a = lean;
  for (let k = 0; k < 6; k++) { a += curl + (R(seed * 7 + k, 3) - 0.5) * 0.06; x += Math.sin(a) * 340; y -= Math.cos(a) * 340; pts.push([x, y]); }
  return pts;
}
function strand(g, pts, w, col, hi, edge = null) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (edge) { g.beginPath(); pathCR(g, pts, false); g.strokeStyle = edge; g.lineWidth = w + 4; g.stroke(); }
  g.beginPath(); pathCR(g, pts, false); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  if (hi) { g.beginPath(); pathCR(g, pts.map(([x, y]) => [x - w * 0.22, y]), false); g.strokeStyle = hi; g.lineWidth = Math.max(1.5, w * 0.26); g.stroke(); }
}
function buildMacro() {
  const c = mkCanvas(), g = c.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#EFE3D6'); gr.addColorStop(0.55, '#E5CDBA'); gr.addColorStop(1, '#D7A893');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) {   // soft window light, out of focus
    const x = R(i, 201) * W, y = R(i, 202) * 900, r = 120 + R(i, 203) * 220;
    const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, 'rgba(255,250,240,0.55)'); b.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const far = mkCanvas(), fg = far.getContext('2d');
  for (let i = 0; i < 110; i++) strand(fg, strandPts(-300 + R(i, 211) * 1700, 0.15 + R(i, 212) * 0.35, 0.02 + R(i, 213) * 0.04, i + 50), 14 + R(i, 214) * 10, `rgba(40,24,18,${0.75 + 0.25 * R(i, 215)})`, null);
  g.filter = 'blur(20px)'; g.drawImage(far, 0, 0); g.filter = 'none';
  // scalp
  g.beginPath(); g.moveTo(0, yS(0)); for (let x = 0; x <= W; x += 20) g.lineTo(x, yS(x)); g.lineTo(W, H); g.lineTo(0, H); g.closePath();
  gr = g.createLinearGradient(0, 1380, 0, H); gr.addColorStop(0, '#E7BCA6'); gr.addColorStop(1, '#B9806C'); g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  for (let i = 0; i < 260; i++) { const x = R(i, 221) * W, y = yS(x) + 10 + R(i, 222) * 520; g.fillStyle = `rgba(120,60,50,${0.08 + 0.1 * R(i, 223)})`; g.beginPath(); g.ellipse(x, y, 5 + 6 * R(i, 224), 3 + 3 * R(i, 225), 0, 0, TAU); g.fill(); }
  for (let i = 0; i < 40; i++) { const y = 1430 + i * 13; g.strokeStyle = 'rgba(255,230,215,0.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y + Math.sin(i) * 8); g.bezierCurveTo(300, y - 10, 700, y + 14, W, y); g.stroke(); }
  g.restore();
  const mid = mkCanvas(), mg = mid.getContext('2d');
  for (let i = 0; i < 34; i++) strand(mg, strandPts(-200 + R(i, 231) * 1500, 0.2 + R(i, 232) * 0.3, 0.025 + R(i, 233) * 0.03, i + 150), 9 + R(i, 234) * 4, '#2B1A13', 'rgba(150,110,90,0.55)');
  g.filter = 'blur(5px)'; g.drawImage(mid, 0, 0); g.filter = 'none';
  return c;
}
const NEAR = Array.from({ length: 9 }, (_, i) => ({ pts: strandPts(60 + i * 120 + (R(i, 241) - 0.5) * 60, 0.22 + R(i, 242) * 0.2, 0.03, i + 300), w: 10 + R(i, 243) * 3 }));
const S0 = [520, yS(520) + 14];
const WHITE = [S0, [534, 1180], [574, 900], [640, 620], [730, 330], [850, 30], [980, -300]];
const G0 = [541, 1120];
function pluckD(ta) {
  if (ta < 0) return [0, 0];
  if (ta < 0.7) { const k = E.inOutSine(lin(ta, 0, 0.7)); return [5 * k, -12 * k]; }
  if (ta < 0.85) { const k = E.outCubic(lin(ta, 0.7, 0.85)); return [lerp(5, 55, k), lerp(-12, -118, k)]; }
  const d = ta - 0.85; return [55 + d * 15, -118 - d * 34];
}
function tweezers(g, G, open, { ang = -0.95, sc = 1, alpha = 1 } = {}) {
  g.save(); g.globalAlpha = alpha;
  for (const pass of [0, 1]) for (const sg of [-1, 1]) {
    const a = ang + sg * (0.02 + 0.08 * open);
    const d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
    const tip = [G[0] + n[0] * sg * 7 * sc, G[1] + n[1] * sg * 7 * sc], L = 1200 * sc;
    const end = [tip[0] + d[0] * L, tip[1] + d[1] * L];
    g.beginPath();
    g.moveTo(tip[0] - n[0] * 5 * sc, tip[1] - n[1] * 5 * sc); g.lineTo(end[0] - n[0] * 28 * sc, end[1] - n[1] * 28 * sc);
    g.lineTo(end[0] + n[0] * 28 * sc, end[1] + n[1] * 28 * sc); g.lineTo(tip[0] + n[0] * 5 * sc, tip[1] + n[1] * 5 * sc); g.closePath();
    if (pass === 0) { g.shadowColor = 'rgba(60,30,20,0.35)'; g.shadowBlur = 30 * sc; g.shadowOffsetX = 24 * sc; g.shadowOffsetY = 34 * sc; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fill(); g.shadowColor = 'transparent'; continue; }
    const gr = g.createLinearGradient(tip[0] - n[0] * 20, tip[1] - n[1] * 20, tip[0] + n[0] * 20, tip[1] + n[1] * 20);
    gr.addColorStop(0, '#5C636C'); gr.addColorStop(0.45, '#F2F5F8'); gr.addColorStop(0.6, '#C9CFD6'); gr.addColorStop(1, '#717983');
    g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(40,44,50,0.6)'; g.lineWidth = 1.5; g.stroke();
  }
  g.restore();
}
function sceneMacro(g, ta, { zoom = 1, back = 0 } = {}) {
  g.save();
  const z = zoom * (1 + 0.07 * E.inOutSine(clamp((ta + 1) / 5.6)));
  M.zoomAbout(g, z, S0[0], S0[1] - 40);
  g.drawImage(MACRO, 0, 0);
  const sway = (i) => Math.sin(ta * 1.3 + i) * 4;
  for (let i = 0; i < NEAR.length; i++) if (i % 2 === 0) strand(g, NEAR[i].pts.map(([x, y], k) => [x + sway(i) * k * 0.3, y]), NEAR[i].w, '#22140E', 'rgba(170,125,100,0.65)');
  // the grey hair, clipped to above the scalp
  const d = pluckD(ta);
  const pts = WHITE.map(([x, y]) => [x + d[0], y + d[1]]);
  g.save(); g.beginPath(); g.moveTo(-200, -400); g.lineTo(W + 200, -400); for (let x = W + 200; x >= -200; x -= 20) g.lineTo(x, yS(x)); g.closePath(); g.clip();
  g.save(); g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 18; strand(g, pts, 12, '#F7F5F0', 'rgba(255,255,255,1)', '#8E837A'); g.restore();
  if (ta > 0.7) {   // root with its whitish sheath
    const r = pts[0]; g.fillStyle = 'rgba(250,246,240,0.85)'; g.strokeStyle = '#BDB2A8'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(r[0] + 2, r[1] - 18, 11, 30, -0.05, 0, TAU); g.fill(); g.stroke();
  }
  g.restore();
  if (ta > 0.72) { g.fillStyle = 'rgba(110,50,40,0.6)'; g.beginPath(); g.ellipse(S0[0], S0[1] - 12, 9, 4, 0, 0, TAU); g.fill(); }
  for (let i = 0; i < NEAR.length; i++) if (i % 2 === 1) strand(g, NEAR[i].pts.map(([x, y], k) => [x + sway(i) * k * 0.3, y]), NEAR[i].w, '#22140E', 'rgba(170,125,100,0.65)');
  // tweezers: approach, close, pull
  const app = ta < -0.3 ? E.inCubic(1 - lin(ta, -1, -0.3)) : 0;
  const open = ta < -0.3 ? 1 : ta < 0 ? 1 - E.inOutSine(lin(ta, -0.3, 0)) : 0;
  const G = [G0[0] + d[0] + app * 560, G0[1] + d[1] - app * 760];
  tweezers(g, G, open);
  g.restore();
}

// ------------------------------------------------------------------ skin section (H&E-like, prerendered)
const SKIN = 600, FLEN = 820, SC = 1.5;
const FOLLS = [{ x: 270, a: -6, pig: true }, { x: 540, a: 5, pig: false }, { x: 820, a: -3, pig: true }];
function fgeo(f) {
  const a = f.a * DEG, u = [Math.sin(a), Math.cos(a)], n = [Math.cos(a), -Math.sin(a)], P = [f.x, SKIN];
  const at = (s, w = 0) => [P[0] + u[0] * FLEN * s + n[0] * w, P[1] + u[1] * FLEN * s + n[1] * w];
  return { u, n, P, B: at(1), at };
}
function buildSection() {
  const c = mkCanvas(W * SC, H * SC), g = c.getContext('2d'); g.scale(SC, SC);
  g.fillStyle = C.slide; g.fillRect(0, 0, W, H);
  // hypodermis: fat cells
  g.fillStyle = '#F8EEDC'; g.fillRect(0, 1480, W, H - 1480);
  for (let i = 0; i < 160; i++) {
    const x = (i % 14) * 82 + (Math.floor(i / 14) % 2) * 41 + (R(i, 301) - 0.5) * 20, y = 1520 + Math.floor(i / 14) * 70 + (R(i, 302) - 0.5) * 16;
    g.beginPath(); g.ellipse(x, y, 40 + 6 * R(i, 303), 34 + 6 * R(i, 304), R(i, 305), 0, TAU); g.fillStyle = '#FCF6EA'; g.fill(); g.strokeStyle = '#E4B6BE'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#8A5E9E'; g.beginPath(); g.ellipse(x + 30, y + 10, 5, 3, 0.5, 0, TAU); g.fill();
  }
  // dermis
  g.beginPath(); g.moveTo(0, SKIN + 40); for (let x = 0; x <= W; x += 30) g.lineTo(x, SKIN + 46 + Math.sin(x * 0.03) * 10);
  for (let x = W; x >= 0; x -= 30) g.lineTo(x, 1500 + Math.sin(x * 0.012) * 20); g.closePath();
  let gr = g.createLinearGradient(0, SKIN, 0, 1500); gr.addColorStop(0, '#F3D3D0'); gr.addColorStop(1, '#ECC4C5'); g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  g.lineCap = 'round';
  for (let i = 0; i < 300; i++) {
    const x = R(i, 311) * W, y = SKIN + 60 + R(i, 312) * 860, a = R(i, 313) * Math.PI, L = 50 + R(i, 314) * 110;
    g.strokeStyle = `rgba(212,120,145,${0.18 + 0.2 * R(i, 315)})`; g.lineWidth = 3 + 3 * R(i, 316);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L / 2 + 14, y + Math.sin(a) * L / 2 - 14, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
  for (let i = 0; i < 180; i++) { const x = R(i, 321) * W, y = SKIN + 60 + R(i, 322) * 860; g.fillStyle = 'rgba(120,70,150,0.7)'; g.beginPath(); g.ellipse(x, y, 7, 3.5, R(i, 323) * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 9; i++) {
    const x = 60 + R(i, 331) * 960, y = SKIN + 90 + R(i, 332) * 780;
    g.strokeStyle = '#D2555F'; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, 26, 12, R(i, 333) * 3, 0, TAU); g.stroke();
    for (let k = 0; k < 3; k++) { g.fillStyle = '#E0606A'; g.beginPath(); g.arc(x - 10 + k * 10, y, 4, 0, TAU); g.fill(); }
  }
  g.restore();
  // epidermis with rete ridges + stratum corneum
  g.beginPath(); g.moveTo(0, SKIN - 6);
  for (let x = 0; x <= W; x += 20) g.lineTo(x, SKIN - 6 + Math.sin(x * 0.02) * 2);
  for (let x = W; x >= 0; x -= 10) g.lineTo(x, SKIN + 44 + Math.max(0, Math.sin(x * 0.045)) * 22);
  g.closePath();
  gr = g.createLinearGradient(0, SKIN - 6, 0, SKIN + 66); gr.addColorStop(0, '#D6B0DD'); gr.addColorStop(1, '#B07EC2'); g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  for (let r = 0; r < 4; r++) for (let x = 6; x < W; x += 15) { g.fillStyle = r < 1 ? 'rgba(120,80,150,0.45)' : '#6B3F87'; g.beginPath(); g.ellipse(x + (r % 2) * 7, SKIN + 6 + r * 13 + Math.sin(x) * 2, r < 1 ? 6 : 4.5, r < 1 ? 2 : 4, 0, 0, TAU); g.fill(); }
  g.restore();
  g.strokeStyle = 'rgba(232,160,190,0.8)'; g.lineWidth = 2;
  for (let k = 0; k < 4; k++) { g.beginPath(); for (let x = 0; x <= W; x += 24) g.lineTo(x, SKIN - 10 - k * 5 + Math.sin(x * 0.05 + k) * 2); g.stroke(); }
  // follicles
  for (const f of FOLLS) {
    const { u, n, B, at } = fgeo(f);
    // sebaceous gland + arrector pili behind
    const sgC = at(0.16, 78);
    for (const [dx, dy, r] of [[0, 0, 36], [26, 26, 28], [-6, 40, 26]]) { g.beginPath(); g.arc(sgC[0] + dx, sgC[1] + dy, r, 0, TAU); g.fillStyle = '#F6E2B4'; g.fill(); g.strokeStyle = '#B98BCB'; g.lineWidth = 4; g.stroke(); }
    for (let k = 0; k < 10; k++) { g.fillStyle = 'rgba(120,80,140,0.6)'; g.beginPath(); g.arc(sgC[0] + (R(k + f.x, 341) - 0.4) * 50, sgC[1] + (R(k + f.x, 342) - 0.3) * 60, 3.5, 0, TAU); g.fill(); }
    const m0 = at(0.34, 44), m1 = [f.x + 200, SKIN + 56];
    g.beginPath(); g.moveTo(m0[0], m0[1] - 12); g.lineTo(m1[0], m1[1] - 6); g.lineTo(m1[0] + 8, m1[1] + 6); g.lineTo(m0[0] + 6, m0[1] + 12); g.closePath();
    g.fillStyle = '#DD6E74'; g.fill();
    g.strokeStyle = 'rgba(150,40,50,0.4)'; g.lineWidth = 1.5; for (let k = 1; k < 8; k++) { const p = [lerp(m0[0], m1[0], k / 8), lerp(m0[1], m1[1], k / 8)]; g.beginPath(); g.moveTo(p[0] - 4, p[1] - 8); g.lineTo(p[0] + 4, p[1] + 8); g.stroke(); }
    const tube = (w, col, s0 = 0, s1 = 0.92) => { g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 2 * w; g.beginPath(); const a = at(s0), b = at(s1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
    tube(46, '#EAA1AF'); g.fillStyle = '#EAA1AF'; g.beginPath(); g.arc(B[0], B[1], 84, 0, TAU); g.fill();
    tube(38, '#C29BD4'); g.fillStyle = '#C29BD4'; g.beginPath(); g.arc(B[0], B[1], 75, 0, TAU); g.fill();
    for (let s = 0.02; s < 0.92; s += 0.022) for (const sg of [-1, 1]) { const p = at(s, sg * (30 + 3 * R(s * 100 + sg, 351))); g.fillStyle = '#6E4A90'; g.beginPath(); g.ellipse(p[0], p[1], 4.5, 3, 0, 0, TAU); g.fill(); }
    for (let k = 0; k < 9; k++) for (const sg of [-1, 1]) { const p = at(0.27 + k * 0.012, sg * 42); g.fillStyle = '#7DBB8C'; g.beginPath(); g.arc(p[0], p[1], 9, 0, TAU); g.fill(); g.fillStyle = '#3E7A50'; g.beginPath(); g.arc(p[0], p[1], 3.5, 0, TAU); g.fill(); }
    tube(22, '#D3E9F1', 0.1, 0.86);
    g.fillStyle = '#DDB6DA'; g.beginPath(); g.arc(B[0], B[1], 60, 0, TAU); g.fill();
    for (let k = 0; k < 40; k++) { const a = R(k + f.x, 361) * TAU, r = 30 + R(k + f.x, 362) * 26; g.fillStyle = '#7B4F98'; g.beginPath(); g.arc(B[0] + Math.cos(a) * r, B[1] + Math.sin(a) * r, 3.5, 0, TAU); g.fill(); }
    const pc = at(1.03); g.save(); g.translate(pc[0], pc[1]); g.rotate(-f.a * DEG);
    g.beginPath(); g.ellipse(0, 0, 24, 38, 0, 0, TAU); g.fillStyle = '#F2A8A8'; g.fill();
    for (let k = 0; k < 8; k++) { g.fillStyle = '#A0507A'; g.beginPath(); g.arc((R(k, 371) - 0.5) * 28, (R(k, 372) - 0.5) * 50, 3, 0, TAU); g.fill(); }
    if (f.pig) for (let k = 0; k < 6; k++) { const a = -Math.PI * (0.15 + 0.7 * k / 5); g.fillStyle = '#6B3B22'; g.beginPath(); g.arc(Math.cos(a) * 34, -6 + Math.sin(a) * 46, 6, 0, TAU); g.fill(); }
    g.restore();
  }
  return c;
}
// hair shaft of follicle f: root at the bulb, through the pore, out into the air
function shaftPts(f, out = 0) {
  const { u, n, at } = fgeo(f);
  const pts = [at(0.93), at(0.6), at(0.25), at(0), at(-0.25, 22), at(-0.62, 80), at(-1.1, 200), at(-1.6, 360)];
  return pts.map(([x, y]) => [x - u[0] * out, y - u[1] * out]);
}
function shaft(g, f, { out = 0, len = 9999, pig = f.pig, grayLen = 0, club = false, alpha = 1 } = {}) {
  if (len <= 2) return;
  let pts = cutPoly(shaftPts(f, out), len);
  g.save(); g.globalAlpha = alpha;
  if (pig) strand(g, pts, 24, '#3B2217', 'rgba(150,110,85,0.75)');
  else strand(g, pts, 24, '#F4F1EC', 'rgba(255,255,255,1)', '#A69C94');
  if (grayLen > 0 && pig) strand(g, cutPoly(pts, grayLen), 24, '#F4F1EC', 'rgba(255,255,255,1)', '#A69C94');
  if (club) { const r = pts[0]; g.fillStyle = 'rgba(252,248,242,0.9)'; g.strokeStyle = '#BDB2A8'; g.lineWidth = 3; g.beginPath(); g.ellipse(r[0], r[1] - 20, 20, 40, -fgeo(f).u[0], 0, TAU); g.fill(); g.stroke(); }
  g.restore();
}

// ------------------------------------------------------------------ hair bulb x400
const BX = [540, 1840];   // pigmented bulb, grey bulb (world x)
const BY = 1230;
function bulbScene(g, t, c) {
  g.fillStyle = '#F2D7D3'; g.fillRect(-4000, -4000, 9000, 9000);
  const view = { x0: c.x - W / 2 / c.s - 100, x1: c.x + W / 2 / c.s + 100, y0: c.y - 960 / c.s - 100, y1: c.y + 960 / c.s + 100 };
  const inView = (x, y) => x > view.x0 && x < view.x1 && y > view.y0 && y < view.y1;
  g.lineCap = 'round';
  for (let i = 0; i < 700; i++) {   // collagen
    const x = -400 + R(i, 401) * 3000, y = -2800 + R(i, 402) * 4800; if (!inView(x, y)) continue;
    const a = R(i, 403) * Math.PI, L = 120 + R(i, 404) * 200;
    g.strokeStyle = `rgba(214,120,145,${0.2 + 0.2 * R(i, 405)})`; g.lineWidth = 6 + 6 * R(i, 406);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L / 2 + 30, y + Math.sin(a) * L / 2 - 30, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
  for (let b = 0; b < 2; b++) {
    const X = BX[b], pig = b === 0;
    if (X + 500 < view.x0 || X - 500 > view.x1) continue;
    const shape = (hw, r, yTop = -3000) => { g.beginPath(); g.rect(X - hw, yTop, 2 * hw, BY - yTop); g.moveTo(X + r, BY); g.arc(X, BY, r, 0, TAU); };
    shape(250, 370); g.fillStyle = '#EAA1AF'; g.fill();
    shape(215, 335); g.fillStyle = '#C9A6DA'; g.fill();
    // ORS cells
    for (let i = 0; i < 260; i++) {
      const sd = i % 2 ? 1 : -1, y = -2900 + Math.floor(i / 2) * 32 + (R(i, 411) - 0.5) * 8;
      const x = y < BY - 200 ? X + sd * (182 + R(i, 412) * 26) : null;
      if (x === null || !inView(x, y)) continue;
      g.fillStyle = '#B88FCC'; g.beginPath(); g.ellipse(x, y, 20, 15, 0, 0, TAU); g.fill();
      g.fillStyle = '#6E4A90'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill();
    }
    for (let i = 0; i < 70; i++) { const a = Math.PI * (i / 69), x = X + Math.cos(a) * 318, y = BY + Math.sin(a) * 318; g.fillStyle = '#B88FCC'; g.beginPath(); g.ellipse(x, y, 18, 14, a, 0, TAU); g.fill(); g.fillStyle = '#6E4A90'; g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.fill(); }
    // stem cell reserve (bulge), visible on the grey follicle when the camera climbs
    if (!pig) {
      const yr = lerp(20, 65, E.inOutSine(lin(t, 25.0, 26.8)));
      for (let i = 0; i < 24; i++) {
        const sd = i % 2 ? 1 : -1, y = -1700 + Math.floor(i / 2) * 30, x = X + sd * (238 + 14 * R(i, 421));
        const thr = 28 + R(i, 422) * 34, k = clamp((thr - yr) / 4);
        if (k <= 0 || !inView(x, y)) continue;
        g.globalAlpha = k; g.fillStyle = '#7FBE8E'; g.beginPath(); g.arc(x, y, 22 * (0.6 + 0.4 * k), 0, TAU); g.fill();
        g.fillStyle = '#3E7A50'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); g.globalAlpha = 1;
      }
    }
    // IRS + shaft column
    g.fillStyle = '#D3E9F1'; g.fillRect(X - 150, -3000, 300, 3000 + 930);
    g.fillStyle = pig ? '#E9D2C2' : '#F6F3EE'; g.fillRect(X - 112, -3000, 224, 3000 + 1000);
    // matrix
    g.fillStyle = '#E2C3E1'; g.beginPath(); g.arc(X, BY, 300, 0, TAU); g.fill();
    for (let i = 0; i < 230; i++) {
      const a = R(i, 431) * TAU, r = 60 + Math.sqrt(R(i, 432)) * 235, x = X + Math.cos(a) * r, y = BY + Math.sin(a) * r;
      if (((x - X) / 150) ** 2 + ((y - (BY + 100)) / 195) ** 2 < 1) continue;
      g.fillStyle = '#D6B2DA'; g.beginPath(); g.ellipse(x, y, 22, 19, a, 0, TAU); g.fill();
      g.fillStyle = '#7B4F98'; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill();
      if (pig && y < BY - 60) for (let k = 0; k < 3; k++) { g.fillStyle = '#3A1A0E'; g.beginPath(); g.arc(x + (R(i * 3 + k, 433) - 0.5) * 26, y + (R(i * 3 + k, 434) - 0.5) * 22, 3.2, 0, TAU); g.fill(); }
    }
    // shaft cells flowing upward
    for (let col = 0; col < 5; col++) for (let k = 0; k < 120; k++) {
      const y0 = BY - 180 - k * 64 - col * 13 - ((t * 38) % 64);
      if (y0 < -2900 || !inView(X, y0)) continue;
      const x = X - 88 + col * 44, el = clamp((BY - 180 - y0) / 500);
      const ry = 22 + 18 * el, rx = 19 - 5 * el;
      g.fillStyle = pig ? `rgba(150,95,65,${0.35 + 0.45 * el})` : 'rgba(255,255,255,0.75)';
      g.beginPath(); g.ellipse(x, y0, rx, ry, 0, 0, TAU); g.fill();
      g.strokeStyle = pig ? 'rgba(90,50,30,0.35)' : 'rgba(160,175,185,0.5)'; g.lineWidth = 2; g.stroke();
      if (pig) { const nG = Math.round(2 + 6 * el); for (let q = 0; q < nG; q++) { g.fillStyle = '#3A1A0E'; g.beginPath(); g.arc(x + (R(k * 13 + q + col * 7, 441) - 0.5) * rx * 1.4, y0 + (R(k * 13 + q + col * 5, 442) - 0.5) * ry * 1.6, 3.4, 0, TAU); g.fill(); } }
      else if (R(k + col * 120, 443) > 0.55 && el > 0.4) { g.strokeStyle = 'rgba(150,175,195,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(x + 4, y0 - 6, 5 + 4 * R(k, 444), 0, TAU); g.stroke(); }
    }
    // papilla with a capillary loop
    g.save(); g.beginPath(); g.ellipse(X, BY + 100, 135, 180, 0, 0, TAU);
    const pg = g.createRadialGradient(X - 30, BY + 40, 20, X, BY + 100, 190); pg.addColorStop(0, '#F8C2BF'); pg.addColorStop(1, '#E98F95');
    g.fillStyle = pg; g.fill(); g.clip();
    for (let i = 0; i < 40; i++) { g.fillStyle = '#A0507A'; g.beginPath(); g.ellipse(X + (R(i, 451) - 0.5) * 240, BY + 100 + (R(i, 452) - 0.5) * 320, 8, 5, R(i, 453) * 3, 0, TAU); g.fill(); }
    g.strokeStyle = '#D2454F'; g.lineWidth = 14; g.beginPath(); g.moveTo(X - 40, BY + 300); g.bezierCurveTo(X - 60, BY + 40, X + 60, BY + 40, X + 40, BY + 300); g.stroke();
    g.restore();
    // melanocytes on the papilla apex
    for (let i = 0; i < 8; i++) {
      const th = -Math.PI * (0.12 + 0.76 * i / 7), cx = X + Math.cos(th) * 160, cy = BY + 100 + Math.sin(th) * 205;
      if (pig) {
        g.lineCap = 'round';
        for (let dnd = -1; dnd <= 1; dnd++) {
          const a = th + dnd * 0.55, L = 90 + 30 * R(i * 3 + dnd, 461);
          const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L - 20;
          g.strokeStyle = '#7A4628'; g.lineWidth = 9; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo((cx + ex) / 2 + 12, (cy + ey) / 2 - 10, ex, ey); g.stroke();
          for (let q = 0; q < 4; q++) { const p = ((t * 0.45 + q / 4 + R(i + dnd, 462)) % 1); g.fillStyle = '#2E140A'; g.beginPath(); g.arc(lerp(cx, ex, p), lerp(cy, ey, p) - Math.sin(p * Math.PI) * 6, 5, 0, TAU); g.fill(); }
        }
        g.fillStyle = '#8A522F'; g.beginPath(); g.ellipse(cx, cy, 28, 19, th + Math.PI / 2, 0, TAU); g.fill();
        g.fillStyle = '#3F1F10'; g.beginPath(); g.arc(cx, cy, 8, 0, TAU); g.fill();
      } else {
        g.setLineDash([8, 8]); g.strokeStyle = 'rgba(140,120,110,0.55)'; g.lineWidth = 3;
        g.beginPath(); g.ellipse(cx, cy, 28, 19, th + Math.PI / 2, 0, TAU); g.stroke(); g.setLineDash([]);
      }
    }
  }
}

// ------------------------------------------------------------------ cameras
function camAt(keys, t) {
  if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2], s: keys[0][3] };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) {
      const k = E.inOutCubic(lin(t, a[0], b[0])), s = a[3] * (b[3] / a[3]) ** k;
      const kz = Math.abs(Math.log(b[3] / a[3])) > 0.05 ? Math.log(s / a[3]) / Math.log(b[3] / a[3]) : k;
      return { x: lerp(a[1], b[1], kz), y: lerp(a[2], b[2], kz), s };
    }
  }
  const l = keys[keys.length - 1]; return { x: l[1], y: l[2], s: l[3] };
}
const CY = 960;
const applyCam = (g, c) => { g.translate(W / 2, CY); g.scale(c.s, c.s); g.translate(-c.x, -c.y); };
const proj = (c, [x, y]) => [W / 2 + (x - c.x) * c.s, CY + (y - c.y) * c.s];
const SECK = [[6.6, 540, 980, 1.0], [15.0, 540, 950, 1.07], [27.0, 540, 960, 1.0], [35.0, 540, 950, 1.03], [35.9, 540, 175, 0.55], [41.0, 540, 190, 0.56], [41.9, 590, 860, 1.25], [48.5, 590, 840, 1.3]];
const BULK = [[15.0, 540, 1080, 1.0], [20.0, 540, 1040, 1.08], [21.0, 1840, 1060, 1.05], [23.6, 1840, 1060, 1.05], [24.6, 1840, -1480, 1.0], [27.0, 1840, -1480, 1.04]];

// ------------------------------------------------------------------ text
function caption(g, lines, t0, t1, t, { y = 430, size = 78 } = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const out = st(t, t1, t1 + 0.2), inn = st(t, t0, t0 + 0.15), lh = size * 1.22;
  g.save();
  const top = y - size * 1.4, bot = y + (lines.length - 1) * lh + size * 0.55;
  const gr = g.createLinearGradient(0, top - 70, 0, bot + 70);
  gr.addColorStop(0, 'rgba(255,252,248,0)'); gr.addColorStop(0.28, 'rgba(255,252,248,0.82)'); gr.addColorStop(0.72, 'rgba(255,252,248,0.82)'); gr.addColorStop(1, 'rgba(255,252,248,0)');
  g.globalAlpha = inn * (1 - out); g.fillStyle = gr; g.fillRect(0, top - 70, W, bot - top + 140);
  let wi = 0;
  lines.forEach(([str, col], li) => {
    let sz = size; g.font = DF(sz); g.letterSpacing = '0px';
    let tw = g.measureText(str).width; if (tw > 970) { sz *= 970 / tw; g.font = DF(sz); tw = g.measureText(str).width; }
    const sp = g.measureText(' ').width;
    let x = W / 2 - tw / 2; const by = y + li * lh - out * 30;
    for (const w of str.split(' ')) {
      const ww = g.measureText(w).width, k = E.outCubic(clamp((t - t0 - wi * 0.07) / 0.3)); wi++;
      if (k > 0) { g.save(); g.beginPath(); g.rect(x - 12, by - sz * 1.05, ww + 24, sz * 1.35); g.clip(); g.globalAlpha = 1 - out; g.fillStyle = col || C.ink; g.fillText(w, x, by + (1 - k) * sz * 1.2); g.restore(); }
      x += ww + sp;
    }
  });
  g.restore();
}
function stamp(g, str, t0, t1, t, { y = 900, size = 96, rot = -0.09, sub = null } = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const k = lin(t, t0, t0 + 0.22), out = st(t, t1, t1 + 0.2);
  const sc = lerp(2.2, 1, E.outBack(k, 2.2));
  g.save(); g.globalAlpha = Math.min(1, k * 3) * (1 - out);
  g.translate(W / 2, y); g.rotate(rot); g.scale(sc, sc);
  g.font = DF(size); const tw = g.measureText(str).width, bw = tw + 90, bh = size * 1.55;
  g.fillStyle = 'rgba(255,252,248,0.88)'; M.rrect(g, -bw / 2, -bh / 2, bw, bh, 22); g.fill();
  g.strokeStyle = C.red; g.lineWidth = 10; M.rrect(g, -bw / 2, -bh / 2, bw, bh, 22); g.stroke();
  g.lineWidth = 3; M.rrect(g, -bw / 2 + 14, -bh / 2 + 14, bw - 28, bh - 28, 14); g.stroke();
  g.fillStyle = C.red; g.textAlign = 'center'; g.fillText(str, 0, size * 0.36);
  // worn ink
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + 0.4 * R(i, 501)})`; g.beginPath(); g.arc((R(i, 502) - 0.5) * bw, (R(i, 503) - 0.5) * bh, 2 + 5 * R(i, 504), 0, TAU); g.fill(); }
  g.restore();
  if (sub && k > 0.6) { g.save(); g.globalAlpha = lin(t, t0 + 0.3, t0 + 0.6) * (1 - out); txt(g, sub, W / 2, y + size * 1.35, UF(38), C.ink, 'center'); g.restore(); }
}
function label(g, kin, alpha, title, sub, A, T, align = 'left') {
  if (kin <= 0 || alpha <= 0) return;
  g.save(); g.globalAlpha = alpha;
  const k1 = E.outCubic(clamp(kin * 1.8)), k2 = E.outCubic(clamp(kin * 1.8 - 0.8));
  const ex = T[0] + (align === 'left' ? -14 : 14), ey = T[1] - 16;
  g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(lerp(A[0], ex, k1), lerp(A[1], ey, k1)); g.stroke();
  g.fillStyle = C.ink; g.beginPath(); g.arc(A[0], A[1], 7, 0, TAU); g.fill();
  g.lineWidth = 2; g.beginPath(); g.arc(A[0], A[1], 15 + 6 * (1 - k1), 0, TAU); g.stroke();
  if (k2 > 0) {
    const dx = (align === 'left' ? -1 : 1) * (1 - k2) * 36;
    g.font = DF(40); const tw = g.measureText(title).width; g.font = UF(30); const sw = sub ? g.measureText(sub).width : 0;
    const pw = Math.max(tw, sw) + 36, px0 = align === 'left' ? T[0] + dx - 18 : T[0] + dx - pw + 18;
    g.globalAlpha = alpha * k2;
    g.fillStyle = 'rgba(255,252,248,0.86)'; M.rrect(g, px0, T[1] - 52, pw, sub ? 104 : 70, 14); g.fill();
    txt(g, title, T[0] + dx, T[1], DF(40), C.ink, align);
    if (sub) txt(g, sub, T[0] + dx, T[1] + 38, UF(30), C.gray, align);
  }
  g.restore();
}
function badge(g, kind, label_, t, alpha = 1, extra = null) {
  if (alpha <= 0) return;
  g.save(); g.globalAlpha = alpha;
  g.font = DF(30); const lw = g.measureText(label_).width, ew = extra ? g.measureText(extra).width + 26 : 0;
  const w = lw + ew + 92, x0 = W / 2 - w / 2, y0 = 214, h = 58;
  g.fillStyle = 'rgba(255,252,248,0.9)'; M.rrect(g, x0, y0, w, h, 29); g.fill();
  g.strokeStyle = 'rgba(30,26,26,0.25)'; g.lineWidth = 1.5; g.stroke();
  const ix = x0 + 36, iy = y0 + h / 2;
  if (kind === 'rec') { g.fillStyle = C.red; g.globalAlpha = alpha * (0.55 + 0.45 * Math.abs(Math.sin(t * 3))); g.beginPath(); g.arc(ix, iy, 9, 0, TAU); g.fill(); g.globalAlpha = alpha; }
  else if (kind === 'mag') { g.strokeStyle = C.ink; g.lineWidth = 3.5; g.beginPath(); g.arc(ix - 2, iy - 2, 9, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(ix + 5, iy + 5); g.lineTo(ix + 12, iy + 12); g.stroke(); }
  else { const dir = kind === 'rew' ? -1 : 1; g.fillStyle = kind === 'rew' ? C.ink : C.red; for (const o of [-8, 7]) { g.beginPath(); g.moveTo(ix + o - dir * 8, iy - 10); g.lineTo(ix + o + dir * 8, iy); g.lineTo(ix + o - dir * 8, iy + 10); g.closePath(); g.fill(); } }
  txt(g, label_, ix + 30, iy + 11, DF(30), C.ink);
  if (extra) txt(g, extra, ix + 30 + lw + 26, iy + 11, DF(30), C.red);
  g.restore();
}
function scaleBar(g, um, pxPerUm, s, alpha = 1) {
  if (alpha <= 0) return;
  const L = um * pxPerUm * s, x = 72, y = 1462;
  g.save(); g.globalAlpha = alpha; g.fillStyle = 'rgba(255,252,248,0.75)'; M.rrect(g, x - 16, y - 46, Math.max(L, 130) + 32, 68, 12); g.fill();
  g.fillStyle = C.ink; g.fillRect(x, y, L, 7); txt(g, `${um} мкм`, x, y - 14, UF(28), C.ink); g.restore();
}

// ------------------------------------------------------------------ section scenes
function midState(t) {   // the grey hair in the middle follicle
  if (t < 8.2) return { len: 9999, out: 0 };
  if (t < 10.6) return { len: 9999, out: 1700 * E.inQuad(lin(t, 8.2, 10.6)), club: true };
  if (t < 27.5) return { len: 0 };
  if (t < 35) return { len: 1700 * E.inOutSine(lin(t, 27.5, 32.6)) };
  if (t < 41.8) return { len: 9999 };
  if (t < 44.85) {
    for (const p of [41.9, 42.6, 43.3]) if (t >= p && t < p + 0.7) { const q = t - p; return q < 0.25 ? { len: 9999, out: 1600 * E.inQuad(q / 0.25), club: true } : { len: 900 * E.outCubic((q - 0.25) / 0.45) }; }
    return t < 41.9 ? { len: 9999 } : { len: 900 };
  }
  return { len: 9999 };
}
function sceneSection(g, t) {
  const c = camAt(SECK, t);
  g.fillStyle = C.slide; g.fillRect(0, 0, W, H);
  g.save(); applyCam(g, c);
  const tiles = c.s < 0.95 ? [-1, 0, 1] : [0];
  for (const tx of tiles) g.drawImage(SEC, tx * W, 0, W, H);
  const yr = lerp(30, 50, E.inOutSine(lin(t, 35.8, 40.6)));
  const inf = st(t, 41.95, 44.3) * (1 - st(t, 44.7, 44.85));
  for (const tx of tiles) {
    g.save(); g.translate(tx * W, 0);
    FOLLS.forEach((f, i) => {
      const id = (tx + 1) * 3 + i, center = tx === 0 && i === 1;
      if (center) {
        // inflammation around the follicle after repeated plucking
        if (inf > 0) {
          const { at } = fgeo(f);
          for (let s = 0; s <= 1; s += 0.1) { const p = at(s); const gl = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 120 + 40 * inf); gl.addColorStop(0, `rgba(225,50,60,${0.22 * inf})`); gl.addColorStop(1, 'rgba(225,50,60,0)'); g.fillStyle = gl; g.beginPath(); g.arc(p[0], p[1], 160, 0, TAU); g.fill(); }
          for (let k = 0; k < 40; k++) { const s = R(k, 511), w = (R(k, 512) - 0.5) * 2, d = lerp(180, 60, inf); const p = at(s, w * d); g.fillStyle = `rgba(90,50,140,${0.8 * inf})`; g.beginPath(); g.arc(p[0], p[1], 6, 0, TAU); g.fill(); }
          if (inf > 0.6) { const B = fgeo(f).B; g.strokeStyle = `rgba(120,90,80,${(inf - 0.6) * 2})`; g.lineWidth = 4; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(B[0] - 60, B[1] - 40 + k * 14); g.lineTo(B[0] + 60, B[1] - 30 + k * 12); g.stroke(); } }
        }
        const m = midState(t);
        if (t > 44.85 && t >= 45.3) {   // snipped
          const p = fgeo(f).P;
          shaft(g, f, { pig: false, len: FLEN * 0.93 + 18 });
          const d = t - 45.3;
          if (d < 1.6) { g.save(); g.globalAlpha = 1 - lin(d, 0.6, 1.6); g.translate(p[0] - 50 * d, p[1] + 380 * d * d + 40 * d); g.rotate(-0.5 * d); g.translate(-p[0], -p[1]);
            const all = shaftPts(f); const L0 = FLEN * 0.93 + 18; const rest = cutPoly(all, 99999); const total = polyLen(rest);
            const tail = []; let acc = 0; for (let k = 1; k < rest.length; k++) { const dd = Math.hypot(rest[k][0] - rest[k - 1][0], rest[k][1] - rest[k - 1][1]); if (acc + dd > L0) { if (!tail.length) { const q = (L0 - acc) / dd; tail.push([lerp(rest[k - 1][0], rest[k][0], q), lerp(rest[k - 1][1], rest[k][1], q)]); } tail.push(rest[k]); } acc += dd; }
            if (tail.length > 1 && total > L0) strand(g, tail, 24, '#F4F1EC', 'rgba(255,255,255,1)', '#A69C94'); g.restore(); }
        } else shaft(g, f, { pig: false, ...m });
      } else {
        const gray = f.pig && id !== 4 ? [0, 41, 0, 36, 0, 0, 46, 33, 0][id] : 0;
        const gl = gray && yr > gray ? clamp((yr - gray) / 6) * 1700 : 0;
        shaft(g, f, { grayLen: gl });
      }
    });
    g.restore();
  }
  g.restore();
  return c;
}
function sectionText(g, t, c) {
  const lk = (a, b) => [lin(t, a, a + 0.5), 1 - st(t, b - 0.25, b)];
  const A = (p) => proj(c, p);
  const fm = fgeo(FOLLS[1]);
  if (t < 10.4) {
    label(g, ...lk(6.9, 10.3), 'ЭПИДЕРМИС', 'верхний слой кожи', A([120, 615]), [70, 470]);
    label(g, ...lk(7.3, 10.3), 'ФОЛЛИКУЛ', 'мешочек, где растёт волос', A(fm.at(0.5, 40)), [1010, 900], 'right');
    label(g, ...lk(7.7, 10.3), 'ЛУКОВИЦА', 'здесь рождается волос', A(fm.at(1, -70)), [70, 1300]);
  }
  caption(g, [['ВОЛОС УШЁЛ —'], ['ФОЛЛИКУЛ ОСТАЛСЯ', C.red]], 10.4, 12.45, t);
  if (t > 10.4 && t < 15) {   // the empty follicle, outlined
    const k = lin(t, 10.5, 10.9) * (1 - st(t, 14.6, 15));
    g.save(); g.globalAlpha = k; g.setLineDash([14, 10]); g.strokeStyle = C.red; g.lineWidth = 4;
    const p0 = A(fm.at(-0.02)), p1 = A(fm.at(1.0)); g.beginPath(); g.ellipse((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 90 * c.s, (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 2 + 100 * c.s), Math.atan2(p1[0] - p0[0], p0[1] - p1[1]) * -1, 0, TAU); g.stroke(); g.restore();
  }
  caption(g, [['СОСЕДИ'], ['НЕ ТРОНУТЫ']], 12.6, 14.8, t);
  for (const [i, tc] of [[0, 12.8], [2, 13.1]]) {
    const k = E.outBack(lin(t, tc, tc + 0.3)) * (1 - st(t, 14.6, 15)); if (k <= 0 || t > 15) continue;
    const p = A(fgeo(FOLLS[i]).at(0.45));
    g.save(); g.translate(p[0], p[1]); g.scale(k, k); g.fillStyle = 'rgba(255,252,248,0.92)'; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.fill();
    g.strokeStyle = C.ink; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-3, 12); g.lineTo(16, -12); g.stroke(); g.restore();
  }
  // time-lapse
  caption(g, [['ЧЕРЕЗ НЕСКОЛЬКО'], ['НЕДЕЛЬ…']], 27.4, 29.6, t);
  caption(g, [['ВЫРАСТЕТ ОДИН —'], ['И ТОЖЕ СЕДОЙ', C.red]], 29.8, 32.8, t);
  if (t > 30.5 && t < 33) label(g, ...lk(30.6, 32.9), '1 ФОЛЛИКУЛ', '= 1 волос', A(fm.at(0.75, 46)), [1010, 1300], 'right');
  stamp(g, 'МИФ', 33.0, 34.85, t, { y: 960, size: 170, sub: 'вырванный волос не «размножается»' });
  // age
  caption(g, [['СЕДЫХ БОЛЬШЕ —'], ['ИЗ-ЗА ВОЗРАСТА', C.red]], 35.6, 38.25, t);
  caption(g, [['А НЕ ИЗ-ЗА'], ['ПИНЦЕТА', C.red]], 38.4, 40.8, t);
  // harm, then cut
  caption(g, [['НО ВЫРЫВАТЬ —'], ['ВРЕДНО', C.red]], 41.4, 44.6, t);
  if (t > 43.4 && t < 44.8) label(g, ...lk(43.5, 44.75), 'ВОСПАЛЕНИЕ', 'фолликул может погибнуть', A(fm.at(0.7, 60)), [1010, 1370], 'right');
  caption(g, [['ЛУЧШЕ'], ['ПОДСТРИЧЬ', C.red]], 45.4, 48.3, t);
  // small tweezers during the repeated plucks, scissors for the cut
  if (t > 41.6 && t < 44.0) {
    for (const p of [41.9, 42.6, 43.3]) {
      if (t < p - 0.3 || t > p + 0.4) continue;
      const q = t - p, pull = q > 0 ? E.inQuad(clamp(q / 0.25)) * 600 : 0, open = q < -0.1 ? 1 - lin(q, -0.3, -0.1) : 0;
      const pore = A(fgeo(FOLLS[1]).at(-0.12));
      tweezers(g, [pore[0], pore[1] - pull], open, { sc: 0.55, alpha: 1 - lin(q, 0.25, 0.4) });
    }
  }
  if (t > 44.9 && t < 46.4) {
    const pore = A(fgeo(FOLLS[1]).at(-0.03)), op = t < 45.3 ? 0.5 * (1 - E.inQuad(lin(t, 45.0, 45.3))) + 0.0 : 0.25 * E.outCubic(lin(t, 45.3, 45.6));
    const enter = E.outCubic(lin(t, 44.9, 45.15)), leave = E.inCubic(lin(t, 45.8, 46.3));
    scissors(g, [pore[0] - 10 - (1 - enter) * 500 - leave * 600, pore[1] - 14], op);
  }
}
function scissors(g, P, open) {
  g.save(); g.translate(P[0] - 260, P[1]); g.scale(-1, 1);
  for (const sg of [-1, 1]) {
    g.save(); g.rotate(sg * (0.06 + open));
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-300, sg * 4); g.lineTo(-300, sg * -2); g.quadraticCurveTo(-150, sg * -26, 0, sg * -22); g.closePath();
    const gr = g.createLinearGradient(0, -20, 0, 20); gr.addColorStop(0, '#6A727C'); gr.addColorStop(0.5, '#EEF2F6'); gr.addColorStop(1, '#7F8791');
    g.shadowColor = 'rgba(60,30,20,0.3)'; g.shadowBlur = 20; g.shadowOffsetY = 18; g.fillStyle = gr; g.fill(); g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(40,44,50,0.6)'; g.lineWidth = 1.5; g.stroke();
    g.lineWidth = 16; g.strokeStyle = '#2B2F36'; g.beginPath(); g.ellipse(120, sg * -40, 70, 44, sg * 0.3, 0, TAU); g.stroke();
    g.restore();
  }
  g.fillStyle = '#C9CFD6'; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fill();
  g.restore();
}
function bulbText(g, t, c) {
  const lk = (a, b) => [lin(t, a, a + 0.5), 1 - st(t, b - 0.25, b)];
  const A = (p) => proj(c, p), X = BX[0];
  label(g, ...lk(15.5, 19.9), 'МЕЛАНОЦИТЫ', 'клетки-«красильщики»', A([X - 125, BY - 40]), [70, 1330]);
  label(g, ...lk(16.2, 19.9), 'МЕЛАНИН', 'пигмент — цвет волоса', A([X + 40, 700]), [1010, 560], 'right');
  label(g, ...lk(16.9, 19.9), 'СОСОЧЕК', 'питает луковицу', A([X + 60, BY + 160]), [1010, 1420], 'right');
  caption(g, [['МЕЛАНИН'], ['КРАСИТ ВОЛОС']], 18.2, 19.9, t);
  label(g, ...lk(21.4, 23.5), 'МЕЛАНОЦИТОВ НЕТ', null, A([BX[1] - 125, BY - 40]), [70, 1360]);
  caption(g, [['А ЗДЕСЬ'], ['ПИГМЕНТА НЕТ', C.red]], 21.2, 22.85, t);
  caption(g, [['НЕТ ЦВЕТА —'], ['ВОЛОС СЕДОЙ', C.red]], 23.0, 24.4, t);
  label(g, ...lk(24.8, 26.9), 'СТВОЛОВЫЕ КЛЕТКИ', 'запас для меланоцитов', A([BX[1] + 240, -1560]), [1010, 1300], 'right');
  caption(g, [['С ВОЗРАСТОМ'], ['ЗАПАС КОНЧАЕТСЯ', C.red]], 25.2, 26.95, t);
}
function sceneEnd(g, t) {
  g.save(); g.filter = 'blur(10px)'; g.drawImage(MACRO, -60, -60, W + 120, H + 120); g.restore();
  g.fillStyle = 'rgba(255,250,244,0.6)'; g.fillRect(0, 0, W, H);
  const lines = [['А У ТЕБЯ', C.ink], ['ТАКОЕ', C.ink], ['БЫЛО?', C.red]];
  lines.forEach(([s, col], i) => {
    const k = E.outCubic(lin(t, 48.5 + i * 0.16, 48.95 + i * 0.16)); if (k <= 0) return;
    const y = 820 + i * 150;
    g.save(); g.beginPath(); g.rect(0, y - 150, W, 185); g.clip(); txt(g, s, W / 2, y + (1 - k) * 170, DF(124), col, 'center'); g.restore();
  });
  const k = E.outCubic(lin(t, 49.6, 50.1));
  if (k > 0) {
    g.save(); g.globalAlpha = k; g.fillStyle = C.red; g.fillRect(W / 2 - 60, 1180, 120, 6);
    txt(g, '@aigerim.bioteacher', W / 2, 1270 + (1 - k) * 30, UF(58, 800), C.ink, 'center');
    txt(g, 'пиши в комментариях', W / 2, 1335 + (1 - k) * 30, UF(38), C.gray, 'center'); g.restore();
  }
}

// ------------------------------------------------------------------ cover
function drawCover(g) {
  sceneMacro(g, 1.0);
  const gr = g.createLinearGradient(0, 0, 0, 1000); gr.addColorStop(0, 'rgba(255,252,248,0.95)'); gr.addColorStop(0.75, 'rgba(255,252,248,0.75)'); gr.addColorStop(1, 'rgba(255,252,248,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, 1000);
  const fit = (s, size) => { g.font = DF(size); const w = g.measureText(s).width; return w > 960 ? size * 960 / w : size; };
  const sz = Math.min(fit('ВЫРВЕШЬ СЕДОЙ —', 96), fit('ВЫРАСТЕТ БОЛЬШЕ?', 96));
  txt(g, 'ВЫРВЕШЬ СЕДОЙ —', W / 2, 420, DF(sz), C.ink, 'center');
  txt(g, 'ВЫРАСТЕТ БОЛЬШЕ?', W / 2, 420 + sz * 1.25, DF(sz), C.red, 'center');
  stamp(g, 'ПРАВДА ИЛИ МИФ?', 0, 9, 1, { y: 820, size: 58, rot: -0.07 });
}

// ------------------------------------------------------------------ film
M.film({
  fonts: [DF(80), UF(40), UF(40, 800)],
  hits: HITS,
  samples: (t) => (t < 6.6 || (t > 41.5 && t < 46.5) ? 7 : 4),
  async init() {
    await Promise.all([document.fonts.load(DF(80), 'ЁЖЯжё—«»'), document.fonts.load(UF(40), 'Жжмкм'), document.fonts.load(UF(40, 800), 'Жж')]);
    MACRO = buildMacro(); SEC = buildSection();
    GRAIN = mkCanvas(512, 512); const gc = GRAIN.getContext('2d'); const id = gc.createImageData(512, 512); const rnd = M.mulberry32(91);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (rnd() - 0.5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    gc.putImageData(id, 0, 0);
  },
  draw(g, u, t) {
    if (COVER) { drawCover(g); return; }
    if (t < 4.6) sceneMacro(g, t);
    else if (t < 5.3) sceneMacro(g, 4.6 - (t - 4.6) * 7.86);
    else if (t < 6.6) sceneMacro(g, -1, { zoom: 16 ** E.inCubic(lin(t, 5.3, 6.6)) });
    else if (t < 15.0 || (t >= 27.0 && t < 48.5)) { const c = sceneSection(g, t); sectionText(g, t, c); }
    else if (t < 27.0) { const c = camAt(BULK, t); g.save(); applyCam(g, c); bulbScene(g, t, c); g.restore(); bulbText(g, t, c); }
    else if (t < 54.0) sceneEnd(g, t);
    else sceneMacro(g, t - 55);
    // macro captions
    caption(g, [['ВЫРВАЛ'], ['СЕДОЙ ВОЛОС', C.red]], 0.75, 2.35, t, { y: 470, size: 88 });
    caption(g, [['СЕДЫХ СТАНЕТ'], ['БОЛЬШЕ?', C.red]], 2.5, 4.5, t, { y: 470, size: 88 });
    stamp(g, 'ПРАВДА ИЛИ МИФ?', 3.4, 4.5, t, { y: 860, size: 64 });
    // HUD
    const mag = t < 5.3 ? 1 : t < 6.6 ? Math.round(16 ** E.inCubic(lin(t, 5.3, 6.6)) * 2.5) : 40;
    if (t > 0.75 && t < 4.6) badge(g, 'rec', 'ЗАМЕДЛЕНИЕ ×8', t, lin(t, 0.75, 0.95));
    else if (t >= 4.6 && t < 6.6) badge(g, 'rew', 'ПЕРЕМОТКА', t, 1, `×${mag}`);
    else if (t >= 6.6 && t < 15.0) badge(g, 'mag', 'МИКРОСКОП', t, 1, '×40');
    else if (t >= 15.0 && t < 24.9) badge(g, 'mag', 'МИКРОСКОП', t, 1, '×400');
    else if (t >= 24.9 && t < 27.0) { const yr = Math.round(lerp(20, 65, E.inOutSine(lin(t, 25.0, 26.8)))); badge(g, 'ff', 'ВОЗРАСТ', t, 1, `${yr} ${yearWord(yr)}`); }
    else if (t >= 27.0 && t < 33.0) { const wk = Math.round(lerp(0, 6, E.inOutSine(lin(t, 27.5, 32.6)))); badge(g, 'ff', 'УСКОРЕНИЕ', t, 1, `НЕДЕЛЯ ${wk}`); }
    else if (t >= 35.4 && t < 41.0) { const yr = Math.round(lerp(30, 50, E.inOutSine(lin(t, 35.8, 40.6)))); badge(g, 'ff', 'ВОЗРАСТ', t, lin(t, 35.4, 35.7), `${yr} ${yearWord(yr)}`); }
    else if (t >= 41.0 && t < 48.5) badge(g, 'mag', 'МИКРОСКОП', t, 1, '×40');
    if (t >= 6.6 && t < 15.0 || t >= 27.0 && t < 48.5) { const c = camAt(SECK, t); scaleBar(g, 400, 26 / 70, c.s, 1 - bump(t, 15, 0.4)); }
    else if (t >= 15.0 && t < 27.0) { const c = camAt(BULK, t); scaleBar(g, 50, 224 / 70, c.s); }
  },
  post(g, u, t) {
    // focus pulls between objectives
    const fb = 22 * st(t, 5.6, 6.58) * (t < 6.6 ? 1 : 0) + 22 * (1 - st(t, 6.6, 7.05)) * (t >= 6.6 ? 1 : 0)
      + 16 * bump(t, 15.0, 0.42) + 16 * bump(t, 27.0, 0.42) + 6 * bump(t, 44.85, 0.15);
    if (fb > 0.4) { g.save(); g.filter = `blur(${fb.toFixed(1)}px)`; g.drawImage(g.canvas, 0, 0); g.restore(); }
    // rewind streaks
    const rw = bump(t, 4.95, 0.4);
    if (rw > 0) { const fr = Math.floor(t * 30); for (let i = 0; i < 8; i++) { const y = Math.floor(R(i + fr * 13, 4) * H), h = 14 + Math.floor(R(i + fr * 7, 9) * 70), dx = (R(i + fr * 5, 5) - 0.5) * 80 * rw; g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h); } }
    // soft lens vignette + grain
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, H * 0.78);
    vg.addColorStop(0, 'rgba(90,60,50,0)'); vg.addColorStop(1, 'rgba(90,60,50,0.28)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (GRAIN) { const fr = Math.floor(t * 60); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.06; const ox = -Math.floor(R(fr, 111) * 512), oy = -Math.floor(R(fr, 112) * 512); for (let x = ox; x < W; x += 512) for (let y = oy; y < H; y += 512) g.drawImage(GRAIN, x, y); g.restore(); }
    // watermark
    g.save(); g.font = UF(38); const wm = '@aigerim.bioteacher'; const ww = g.measureText(wm).width;
    g.fillStyle = 'rgba(255,252,248,0.85)'; M.rrect(g, W / 2 - ww / 2 - 46, 122, ww + 82, 62, 31); g.fill();
    g.fillStyle = C.red; g.beginPath(); g.arc(W / 2 - ww / 2 - 18, 153, 8, 0, TAU); g.fill();
    txt(g, wm, W / 2 - ww / 2 + 2, 166, UF(38), C.ink); g.restore();
  },
});
