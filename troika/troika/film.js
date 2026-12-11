// «Правило трёх» — style «Ночное путешествие»: glowing particles on a deep green night, Lora serif.
// Pure function of time: window.seek(t) paints frame t. The sound is the author's own six clips
// (release v11) played whole; her face is cut in at the start of each sentence (timeline.js FACES,
// composited by tools/composite.sh). Scenes were authored on the v1 timeline: draw() maps final time
// to it through TMAP. Anatomy images: BioRender (assets/br).
import * as M from './lib/motion.js';
import { TMAP, FACES, DURATION } from './timeline.js';
const { W, H, E, clamp, lerp, TAU, hash01 } = M;

const COVER = new URLSearchParams(location.search).has('cover');
const P = 0.8;                                     // 75 bpm grid (the heartbeat)
const LF = (s, w = 600, it = false) => `${it ? 'italic ' : ''}${w} ${Math.round(s)}px Lora`;
const IF = (s, w = 700) => `${w} ${Math.round(s)}px Inter`;
const C = { bg0: '#020D08', bg1: '#0B2A1D', gold: '#FFC46B', cyan: '#7FE6FF', rose: '#FF6FA5', violet: '#B48CFF', red: '#FF5A5F', yel: '#FFE27A', white: '#FFF7EE', dim: 'rgba(255,247,238,0.55)' };
const st = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const lin = (t, a, b) => clamp((t - a) / (b - a));
const win = (t, a, b, f = 0.4) => st(t, a, a + f) * (1 - st(t, b - f, b));   // fade in at a, out by b
const R = (i, s = 1) => hash01(i, s);
const rgba = (hex, a) => { const [r, g, b] = M.hexRgb(hex); return `rgba(${r},${g},${b},${a})`; };

// ------------------------------------------------------------------ timeline (film seconds, from voice.json)
const CH = [   // [start, end, number, title]
  [15.0, 40.6, 'ГЛАВА 1', 'ДОРОГА'], [40.6, 65.5, 'ГЛАВА 2', 'КРЕПОСТЬ'], [65.5, 87.5, 'ГЛАВА 3', 'ДОМ'],
  [87.5, 112.6, 'ГЛАВА 4', 'СТРОЙКА'], [112.6, 125.7, 'ГЛАВА 5', 'СЕРДЦЕ'],
];
const TRIADS = [[22.7, '3 пространства'], [48.6, '3 стены'], [79.5, '3 слоя матки'], [91.4, '3 листка'], [107.1, '3 оболочки'], [123.7, '3 триместра']];
const END = 153;

const HITS_S = [
  [0.4, 'beat', 'sub', { len: 0.5 }], [13.2, 'три', 'bell', { pitch: 'A5' }],
  [15.0, 'chapter', 'whoosh', { len: 0.9, from: 300, to: 1800 }], [17.9, 'count', 'tick'], [21.6, 'map', 'whoosh', { len: 0.8, from: 1800, to: 500 }],
  [22.7, 'triad', 'bell', { pitch: 'E6' }], [24.2, 'label', 'click'], [25.4, 'label', 'click'], [26.6, 'label', 'click'], [35.8, 'label', 'click'],
  [40.6, 'chapter', 'whoosh', { len: 0.9, from: 300, to: 1800 }], [43.1, 'label', 'click'], [48.6, 'triad', 'bell', { pitch: 'E6' }],
  [49.7, 'label', 'click'], [51.1, 'label', 'click'], [52.2, 'label', 'click'], [55.4, 'enter', 'pop', { pitch: 'E5', to: 'A5' }],
  [57.3, 'gate', 'impact'], [59.1, 'chrom', 'tick'], [61.2, 'chrom', 'pop', { pitch: 'A4', to: 'E5' }], [62.6, 'ты', 'bell', { pitch: 'A5' }],
  [65.5, 'chapter', 'whoosh', { len: 0.9, from: 300, to: 1800 }], [75.0, 'div', 'pop', { pitch: 'C5', to: 'E5' }], [75.8, 'div', 'pop', { pitch: 'E5', to: 'G5' }], [76.7, 'div', 'pop', { pitch: 'G5', to: 'C6' }],
  [77.8, 'wall', 'whoosh', { len: 0.7, from: 1600, to: 500 }], [79.5, 'triad', 'bell', { pitch: 'E6' }], [80.3, 'label', 'click'], [81.2, 'label', 'click'], [81.8, 'label', 'click'], [84.2, 'roots', 'sub', { len: 0.8 }],
  [87.5, 'chapter', 'whoosh', { len: 0.9, from: 300, to: 1800 }], [91.4, 'triad', 'bell', { pitch: 'E6' }], [93.3, 'label', 'click'], [94.7, 'label', 'click'], [95.8, 'label', 'click'],
  [98.5, 'organ', 'tick'], [100.6, 'organ', 'tick'], [103.3, 'organ', 'tick'], [107.1, 'triad', 'bell', { pitch: 'E6' }], [108.4, 'label', 'click'], [109.5, 'label', 'click'], [110.3, 'label', 'click'],
  [112.6, 'chapter', 'whoosh', { len: 0.9, from: 300, to: 1800 }], [121.4, 'cut', 'tick'], [122.5, 'cut', 'tick'], [123.7, 'triad', 'bell', { pitch: 'E6' }],
  [126.1, 'recap', 'whoosh', { len: 1.0, from: 400, to: 2000 }], [133.5, 'eye', 'bell', { pitch: 'A5' }], [139.4, 'title', 'impact'], [147.2, 'end', 'bell', { pitch: 'E5' }], [148.4, 'nick', 'tick'],
];
// final time -> v1 time and back (piecewise linear through the TMAP knots)
function pw(x, A, B) {
  if (x <= TMAP[0][A]) return TMAP[0][B];
  for (let i = 1; i < TMAP.length; i++) if (x <= TMAP[i][A]) { const [p, q] = [TMAP[i - 1], TMAP[i]]; return p[B] + (q[B] - p[B]) * (x - p[A]) / Math.max(1e-6, q[A] - p[A]); }
  return TMAP[TMAP.length - 1][B] + (x - TMAP[TMAP.length - 1][A]);
}
const OLD = (t) => pw(t, 0, 1), NEW = (o) => pw(o, 1, 0);
const inFace = (t, pad = 0) => FACES.some(([a, b]) => t > a - pad && t < b + pad);
// sounds land in final time; none while her face is on screen
const HITS = HITS_S.map(([s, ...r]) => [NEW(s), ...r]).filter(([t]) => !inFace(t, 0.1)).map(([t, ...r]) => [t / P, ...r]);
let IMG = {};
// draw a BioRender image centred at (x, y) with width w (height from its aspect)
function pic(g, k, x, y, w, a = 1, rot = 0) {
  const im = IMG[k]; if (!im || a <= 0) return; const h = w * im.height / im.width;
  g.save(); g.globalAlpha *= a; g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
}
const BR = ['embryo4w', 'embryo5w', 'embryo8w', 'fetus12w', 'heart', 'lungs', 'brain', 'oocyte', 'sperm', 'twocell', 'morula', 'blastocyst', 'germdisc',
  'repro', 'uteruswall', 'pregnant', 'babyface', 'hand', 'fetusface', 'newborn', 'skin', 'bone', 'cilia', 'implant'];

// ------------------------------------------------------------------ helpers
function txt(g, s, x, y, f, col, align = 'center', track = 0) {
  g.font = f; g.fillStyle = col; g.textAlign = align; g.letterSpacing = `${track}px`; g.fillText(s, x, y); g.letterSpacing = '0px'; g.textAlign = 'left';
}
function glowTxt(g, s, x, y, f, col, blur = 30, align = 'center', track = 0) {
  g.save(); g.shadowColor = col; g.shadowBlur = blur; txt(g, s, x, y, f, col, align, track); g.shadowBlur = blur * 0.4; txt(g, s, x, y, f, col, align, track); g.restore();
}
function dot(g, x, y, r, col, a = 1, glow = 3) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r * glow);
  gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1 / glow, rgba(col, a * 0.55)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * glow, 0, TAU); g.fill();
  g.fillStyle = rgba('#FFFFFF', a * 0.9); g.beginPath(); g.arc(x, y, r * 0.45, 0, TAU); g.fill();
}
function stroke(g, pts, col, w, a = 1, glow = 18, closed = false) {
  g.save(); g.strokeStyle = rgba(col, a); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = col; g.shadowBlur = glow;
  g.beginPath(); pathCR(g, pts, closed); g.stroke(); g.restore();
}
function pathCR(g, pts, closed = false) {
  const n = pts.length; g.moveTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % n];
    const p0 = closed || i > 0 ? pts[(i - 1 + n) % n] : p1, p3 = closed || i + 2 < n ? pts[(i + 2) % n] : p2;
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) g.closePath();
}
function polyAt(pts, k) {   // point at fraction k along a polyline
  let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let s = clamp(k) * L; for (let i = 0; i < seg.length; i++) { if (s <= seg[i]) { const q = s / seg[i]; return [lerp(pts[i][0], pts[i + 1][0], q), lerp(pts[i][1], pts[i + 1][1], q)]; } s -= seg[i]; }
  return pts[pts.length - 1];
}
const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const beatK = (t) => { const ph = ((t % P) + P) % P; return Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.max(0, ph - 0.22) * 11) * (ph > 0.22 ? 1 : 0); };

// term label: small tracked caption + big serif word, with a thin leader to the anchor
function term(g, t, t0, t1, word, sub, x, y, col, { anchor = null, align = 'center', size = 64 } = {}) {
  const a = win(t, t0, t1, 0.35); if (a <= 0) return;
  const k = E.outCubic(lin(t, t0, t0 + 0.5));
  g.save(); g.globalAlpha = a;
  if (anchor) {
    const ex = x + (align === 'left' ? -16 : align === 'right' ? 16 : 0), ey = anchor[1] < y - size ? y - size * 0.9 : y + 18;
    g.strokeStyle = rgba(col, 0.8); g.lineWidth = 2.5; g.setLineDash([2, 8]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(anchor[0], anchor[1]); g.lineTo(lerp(anchor[0], ex, k), lerp(anchor[1], ey, k)); g.stroke(); g.setLineDash([]);
    dot(g, anchor[0], anchor[1], 6, col, 1, 3);
  }
  glowTxt(g, word, x, y + (1 - k) * 24, LF(size, 700), col, 26, align, 1);
  if (sub) txt(g, sub, x, y + size * 0.72 + (1 - k) * 24, IF(30, 700), C.dim, align, 2);
  g.restore();
}
function title(g, t, t0, t1, lines, y = 470, size = 92) {
  const a = win(t, t0, t1, 0.45); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  lines.forEach(([s, col], i) => { const k = E.outCubic(lin(t, t0 + i * 0.18, t0 + i * 0.18 + 0.7)); g.globalAlpha = a * k; glowTxt(g, s, W / 2, y + i * size * 1.15 + (1 - k) * 30, LF(size, 700), col || C.white, 34); });
  g.restore();
}
function badge(g, t, t0, t1, s, y = 340) {
  const a = win(t, t0, t1, 0.3); if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.font = IF(30, 800); g.letterSpacing = '6px'; const w = g.measureText(s).width + 56;
  g.strokeStyle = rgba(C.gold, 0.7); g.lineWidth = 2; M.rrect(g, W / 2 - w / 2, y - 40, w, 58, 29); g.stroke();
  txt(g, s, W / 2 + 3, y - 1, IF(30, 800), C.gold, 'center', 6); g.restore();
}

// ------------------------------------------------------------------ background, particles
let BG = null, NEB = null, GRAIN = null, VOICE = null, CHUNKS = [], BLOOM = null;
function buildBG() {
  const c = mk(), g = c.getContext('2d');
  const gr = g.createRadialGradient(W / 2, H * 0.45, 50, W / 2, H * 0.5, H * 0.75);
  gr.addColorStop(0, C.bg1); gr.addColorStop(1, C.bg0); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const n = mk(W * 1.5, H * 1.2), ng = n.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = R(i, 11) * n.width, y = R(i, 12) * n.height, r = 160 + R(i, 13) * 380, col = ['#1F8A63', '#2FA37A', '#0F5A44', '#3D8F5A'][i % 4];
    const b = ng.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, rgba(col, 0.10 + 0.08 * R(i, 14))); b.addColorStop(1, rgba(col, 0));
    ng.fillStyle = b; ng.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  NEB = n; return c;
}
function background(g, t, a = 1) {
  g.drawImage(BG, 0, 0);
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter';
  g.drawImage(NEB, -200 + Math.sin(t * 0.05) * 120, -150 + Math.cos(t * 0.04) * 90);
  for (let i = 0; i < 90; i++) {   // drifting dust
    const x = (R(i, 21) * W + t * (6 + 10 * R(i, 22))) % W, y = (R(i, 23) * H - t * (4 + 8 * R(i, 24)) + H * 10) % H;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.5 + R(i, 25)) + i));
    g.fillStyle = rgba(C.white, 0.25 * tw); g.beginPath(); g.arc(x, y, 1.2 + 1.5 * R(i, 26), 0, TAU); g.fill();
  }
  g.restore();
}
// a swimming traveller: glowing head with a wavy tail; dir = heading angle
function traveller(g, x, y, dir, t, i, col = C.cyan, a = 1, s = 1) {
  if (a <= 0.01) return;
  const n = 7, pts = [];
  for (let k = 0; k <= n; k++) {
    const d = k * 9 * s, w = Math.sin(t * 14 + i * 1.7 - k * 0.9) * 4 * s * (k / n);
    pts.push([x - Math.cos(dir) * d - Math.sin(dir) * w, y - Math.sin(dir) * d + Math.cos(dir) * w]);
  }
  g.strokeStyle = rgba(col, 0.55 * a); g.lineWidth = 2.2 * s; g.lineCap = 'round'; g.beginPath(); pathCR(g, pts); g.stroke();
  dot(g, x, y, 4.5 * s, col, a, 3);
}

// BioRender sperm (sperm.png 590x321, head at (70, 45)), head at (x, y) heading dir, w px long
function spermPic(g, x, y, dir, w, t, i, a = 1, glowCol = null) {
  const im = IMG.sperm; if (!im || a <= 0.01) return;
  const rot = dir + 2.66 + Math.sin(t * 11 + i * 1.3) * 0.07, ox = -0.381 * w, oy = -0.195 * w;
  const cx = x - (ox * Math.cos(rot) - oy * Math.sin(rot)), cy = y - (ox * Math.sin(rot) + oy * Math.cos(rot));
  if (glowCol) dot(g, x, y, w * 0.05, glowCol, a, 3);
  pic(g, 'sperm', cx, cy, w, a, rot);
}

// ------------------------------------------------------------------ scenes
// HOOK (final time, author's clip 1; her face 0..3.8): the whole journey previewed along one glowing path,
// then "по три" — a short "3" that flies up into the tracker, and the title.
const HOOK_PATH = [[160, 1210], [340, 1120], [530, 1140], [730, 1040], [880, 900], [760, 760], [540, 730], [330, 680], [250, 560]];
const HOOK_STAGES = [['sperm', 0.06, 150, 'сперматозоид'], ['oocyte', 0.2, 150, 'яйцеклетка'], ['morula', 0.36, 120, 'морула'],
  ['embryo5w', 0.55, 130, 'эмбрион'], ['fetus12w', 0.74, 150, 'плод'], ['newborn', 0.95, 190, 'ты']];
function sceneHook(g, t) {
  background(g, t, st(t, 0, 3));
  const pa = st(t, 3.4, 4.2) * (1 - st(t, 12.0, 12.8));
  if (pa > 0) {
    // the road being drawn
    const k = E.inOutSine(lin(t, 3.6, 10.2)), pts = [];
    for (let q = 0; q <= 60; q++) pts.push(polyAt(HOOK_PATH, q / 60 * Math.max(0.001, k)));
    g.save(); g.globalAlpha = pa; g.setLineDash([2, 14]); stroke(g, HOOK_PATH.map(([x, y]) => [x, y]), C.gold, 3, 0.25, 6); g.setLineDash([]); g.restore();
    stroke(g, pts, C.gold, 5, pa, 22);
    const head = polyAt(HOOK_PATH, k); dot(g, head[0], head[1], 9 + 3 * beatK(t), C.gold, pa, 4);
    // stages appear as the light passes them; they fade into fog on "не помните"
    const fog = st(t, 9.8, 10.8) * 0.65;
    HOOK_STAGES.forEach(([img, f, w, name], i) => {
      const t0 = 3.6 + f * 6.6, kk = E.outBack(lin(t, t0, t0 + 0.5)); if (kk <= 0) return;
      const [x, y] = polyAt(HOOK_PATH, f), a = pa * (1 - fog);
      g.save(); g.globalAlpha = a; const gl = g.createRadialGradient(x, y, 10, x, y, w); gl.addColorStop(0, rgba(C.gold, 0.25)); gl.addColorStop(1, rgba(C.gold, 0)); g.fillStyle = gl; g.fillRect(x - w, y - w, 2 * w, 2 * w); g.restore();
      pic(g, img, x, y, w * kk, a);
      g.save(); g.globalAlpha = a * kk; txt(g, name.toUpperCase(), x, y + w * 0.62 + 30, IF(24, 800), C.white, 'center', 3); g.restore();
    });
    title(g, t, 4.0, 7.1, [['САМОЕ ТРУДНОЕ', C.white], ['ПУТЕШЕСТВИЕ', C.gold]], 430, 80);
    title(g, t, 7.3, 9.8, [['ТЫ ЕГО УЖЕ', C.white], ['ПРОШЁЛ', C.gold]], 430, 80);
    title(g, t, 9.8, 12.2, [['…НО НЕ ПОМНИШЬ', C.dim]], 470, 72);
  }
  // "в этой истории всё происходило по три": a short 3 with six rings, then it flies into the tracker
  const ta = st(t, 12.7, 13.3) * (1 - st(t, 17.4, 17.9));
  if (ta > 0) {
    const fly = E.inOutCubic(lin(t, 16.2, 17.4)), pop = E.outBack(lin(t, 12.8, 13.6)), flash = M.bump(t, 15.8, 0.5);
    const x = W / 2, y = lerp(980, 250, fly), sc = lerp(1, 0.07, fly) * pop * (1 + 0.025 * beatK(t) + 0.06 * flash);
    g.save(); g.globalAlpha = ta; g.translate(x, y); g.scale(sc, sc);
    g.font = LF(560, 700); g.textAlign = 'center'; g.shadowColor = C.gold; g.shadowBlur = 50 + 40 * flash;
    g.lineWidth = 5; g.strokeStyle = rgba(C.gold, 0.9); g.strokeText('3', 0, 190);
    g.globalAlpha = ta * (0.2 + 0.6 * st(t, 15.6, 16.0)); g.fillStyle = C.gold; g.fillText('3', 0, 190);
    g.restore();
    for (let i = 0; i < 6; i++) {   // six triads waiting
      const an = -Math.PI / 2 + i / 6 * TAU, kk = E.outBack(lin(t, 13.4 + i * 0.15, 13.9 + i * 0.15)) * (1 - fly);
      if (kk <= 0) continue;
      g.save(); g.globalAlpha = ta * (1 - fly); g.strokeStyle = rgba(C.gold, 0.7); g.lineWidth = 3; g.shadowColor = C.gold; g.shadowBlur = 16;
      g.beginPath(); g.arc(x + Math.cos(an) * 360, 980 + Math.sin(an) * 360, 34 * kk, 0, TAU); g.stroke(); g.restore();
    }
    title(g, t, 13.6, 16.1, [['ВСЁ ПО ТРИ', C.gold]], 470, 80);
  }
  title(g, t, 16.95, 18.0, [['ПРАВИЛО ТРЁХ', C.gold]], 1000, 104);
}

// CHAPTER 1 — the road
// reproductive tract image (repro.png 756x549) placed at scale RS, centre-top (540, RY)
const RS = 1.3, RY = 690;
const rp = ([x, y]) => [540 + (x - 378) * RS, RY + y * RS];
const MAP = { path: [[378, 548], [378, 470], [378, 400], [378, 330], [376, 250], [365, 170], [330, 110], [270, 78], [200, 58], [140, 36], [85, 22]].map(rp) };
function drawMap(g, t, a, hi = {}) {
  if (a <= 0) return;
  const im = IMG.repro; if (!im) return;
  g.save(); g.globalAlpha = a;
  // soft glow behind the organ
  const gl = g.createRadialGradient(540, RY + 300, 50, 540, RY + 300, 620); gl.addColorStop(0, rgba(C.rose, 0.22)); gl.addColorStop(1, rgba(C.rose, 0)); g.fillStyle = gl; g.fillRect(0, RY - 300, W, 1200);
  g.drawImage(im, 540 - 378 * RS, RY, im.width * RS, im.height * RS);
  // highlights: road (vagina + cervix), home (uterus), tube
  const glow = (pts, col, k, w) => { if (k > 0.01) stroke(g, pts.map(rp), col, w, 0.85 * k, 30); };
  glow([[378, 540], [378, 420], [378, 330]], C.violet, hi.road || 0, 18);
  glow([[300, 60], [455, 60], [440, 200], [378, 280], [318, 200], [300, 60]], C.rose, hi.home || 0, 10);
  glow([[250, 85], [180, 60], [110, 30], [50, 25], [20, 90], [45, 170]], C.gold, hi.tube || 0, 12);
  g.restore();
}
function sceneRoad(g, t) {
  background(g, t);
  // tunnel 15..22: thousands of travellers swimming away into the dark
  const ta = 1 - st(t, 21.3, 22.4);
  if (ta > 0) {
    g.save(); g.globalAlpha = ta; g.globalCompositeOperation = 'lighter';
    const vx = 540, vy = 900;
    for (let k = 0; k < 9; k++) {   // tunnel rings rushing past
      const z = ((k / 9 - t * 0.11) % 1 + 1) % 1, r = 60 / (0.06 + z);
      g.strokeStyle = rgba(C.rose, 0.18 * (1 - z) * clamp(r / 300)); g.lineWidth = 3 + 30 * (1 - z) ** 3;
      g.beginPath(); g.ellipse(vx, vy, r * 0.9, r * 1.25, 0, 0, TAU); g.stroke();
    }
    for (let i = 0; i < 420; i++) {
      const life = ((R(i, 31) + (t - 15) * (0.06 + 0.05 * R(i, 32))) % 1);
      const z = 0.15 + life * 2.2, ang = R(i, 33) * TAU, rad = 120 + R(i, 34) * 520;
      const x = vx + Math.cos(ang) * rad / z, y = vy + Math.sin(ang) * rad * 1.3 / z;
      const dir = Math.atan2(vy - y, vx - x), s = clamp(1.4 / z, 0.25, 2.2);
      traveller(g, x, y, dir, t, i, i % 47 === 0 ? C.gold : C.cyan, clamp(life * 6) * (1 - life) * 1.2, s);
    }
    g.restore();
    // 300 000 000 counter
    const ca = win(t, 17.8, 21.4, 0.3);
    if (ca > 0) {
      const n = Math.round(300 * E.outCubic(lin(t, 17.9, 19.4)));
      g.save(); g.globalAlpha = ca; glowTxt(g, `${n} 000 000`, W / 2, 520, LF(118, 700), C.gold, 40); txt(g, 'ПУТНИКОВ — СПЕРМАТОЗОИДОВ', W / 2, 590, IF(32, 800), C.dim, 'center', 5); g.restore();
    }
  }
  // map 21.6..40.6: three spaces
  const ma = st(t, 21.6, 22.6) * (1 - st(t, 40.0, 40.6));
  if (ma > 0) {
    const hi = { road: M.bump(t, 24.5, 1.0), home: M.bump(t, 26.9, 1.0) + st(t, 38.6, 40), tube: st(t, 34.6, 35.6) };
    drawMap(g, t, ma, hi);
    g.save();
    // travellers flowing up the road; many fade before the tube
    const alive = lerp(1, 0.012, E.inOutSine(lin(t, 34.0, 38.6)));
    for (let i = 0; i < 160; i++) {
      const sp = 0.05 + 0.03 * R(i, 41), k = ((R(i, 42) + (t - 21.6) * sp) % 1);
      const survive = R(i, 43) < alive || i === 7;
      const kk = survive ? k : Math.min(k, 0.25 + 0.5 * R(i, 44));
      const p = polyAt(MAP.path, kk), q = polyAt(MAP.path, kk + 0.01);
      const off = (R(i, 45) - 0.5) * 50 * (1 - kk * 0.9);
      const fade = survive ? 1 : (k > kk ? Math.max(0, 1 - (k - kk) * 12) : 1);
      traveller(g, p[0] + off, p[1], Math.atan2(q[1] - p[1], q[0] - p[0]), t, i, i === 7 ? C.gold : C.cyan, ma * fade * clamp(k * 8), 0.9);
    }
    g.restore();
    title(g, t, 22.6, 27.4, [['ТРИ ПРОСТРАНСТВА', C.white]], 420, 76);
    term(g, t, 24.1, 33.4, 'ДОРОГА', 'влагалище и шейка матки', 650, 1240, C.violet, { anchor: rp([395, 450]), align: 'left', size: 54 });
    term(g, t, 25.3, 33.4, 'МЕСТО ВСТРЕЧИ', 'маточная (фаллопиева) труба', 330, 590, C.cyan, { anchor: rp([120, 30]), align: 'center', size: 54 });
    term(g, t, 26.5, 33.4, 'ДОМ', 'полость матки', 790, 1110, C.rose, { anchor: rp([420, 200]), align: 'left', size: 54 });
    // distance -> marathon
    if (t > 27.6 && t < 34.2) {
      const k = E.inOutCubic(lin(t, 27.8, 30.6)), a2 = win(t, 27.6, 34.2, 0.4);
      const pts = []; for (let q = 0; q <= 40; q++) pts.push(polyAt(MAP.path, q / 40 * k));
      g.save(); g.globalAlpha = a2; g.setLineDash([3, 14]); stroke(g, pts.map(([x, y]) => [x + 30, y]), C.gold, 5, 1, 16); g.setLineDash([]); g.restore();
      title(g, t, 28.0, 34.0, [['НЕСКОЛЬКО СМ', C.gold]], 420, 76);
      title(g, t, 31.3, 34.0, [['= МАРАФОН', C.white], ['ЧЕРЕЗ КОНТИНЕНТ', C.white]], 560, 64);
    }
    term(g, t, 27.0, 33.4, 'ЯИЧНИК', null, 870, 980, C.white, { anchor: rp([640, 165]), size: 34 });
    term(g, t, 35.7, 40.2, 'МАТОЧНАЯ ТРУБА', 'здесь происходит встреча', 330, 590, C.gold, { anchor: rp([150, 40]), size: 54 });
    if (t > 34.2) {
      const n = t < 37.2 ? Math.round(300e6 * (1 - E.inCubic(lin(t, 34.3, 37.2))) + 400) : 0;
      const a3 = win(t, 34.2, 40.3, 0.3);
      g.save(); g.globalAlpha = a3;
      if (t < 37.4) glowTxt(g, n.toLocaleString('ru-RU'), W / 2, 450, LF(96, 700), C.cyan, 30);
      else glowTxt(g, 'НЕСКОЛЬКО СОТЕН', W / 2, 450, LF(84, 700), C.gold, 34);
      g.restore();
    }
  }
}

// CHAPTER 2 — the fortress
const EC = [540, 935], ER = 195;
// oocyte.png 537x549: centre (268, 272); zona outer r 187, zona inner r 160, membrane r 147, corona to r 265
const OS = (ER + 53) / 187;
function egg(g, t, a, rings) {   // rings: show/em [corona, zona, membrane] 0..1 ; closed 0..1
  if (a <= 0) return;
  const im = IMG.oocyte; if (!im) return;
  const [ex, ey] = EC, br = 1 + 0.012 * Math.sin(t * 1.3), s = OS * br;
  g.save(); g.globalAlpha = a;
  const gl = g.createRadialGradient(ex, ey, ER * 0.5, ex, ey, 520 * br); gl.addColorStop(0, 'rgba(255,190,170,0.28)'); gl.addColorStop(1, 'rgba(255,190,170,0)'); g.fillStyle = gl; g.fillRect(ex - 600, ey - 600, 1200, 1200);
  g.drawImage(im, ex - 268 * s, ey - 272 * s, im.width * s, im.height * s);
  const ring = (r, col, k, w) => { if (k <= 0.01) return; g.save(); g.globalAlpha = a * k; g.strokeStyle = col; g.lineWidth = w; g.shadowColor = col; g.shadowBlur = 30; g.beginPath(); g.arc(ex, ey, r * s, 0, TAU); g.stroke(); g.restore(); };
  ring(232, C.rose, rings.em[0], 8);
  ring(174, C.cyan, Math.max(rings.em[1], rings.closed), 10 + 18 * rings.closed);
  ring(147, C.gold, rings.em[2], 7);
  g.restore();
}
function sceneFortress(g, t) {
  background(g, t);
  const a = st(t, 41.6, 43.4) * (1 - st(t, 58.6, 59.4));
  const em = [M.bump(t, 50.0, 1.0), M.bump(t, 51.4, 1.0), M.bump(t, 52.5, 1.0)];
  const closed = st(t, 57.25, 57.6) * (1 - st(t, 58.2, 58.9) * 0.6);
  // attackers 53..58
  const atk = (an) => { const i = Math.floor(((an % TAU) + TAU) % TAU / TAU * 24); return t > 53 && t < 57.3 ? Math.max(0, Math.sin(t * 9 + i)) * 8 : 0; };
  const sc = lerp(0.35, 1, E.outCubic(lin(t, 41.6, 43.6)));
  g.save(); M.zoomAbout(g, sc * (1 + 0.6 * E.inOutCubic(lin(t, 58.4, 59.4))), EC[0], EC[1]);
  egg(g, t, a, { show: [st(t, 47.4, 48.4), st(t, 47.4, 48.4), 1], em, closed, push: atk, nucleus: 1 - st(t, 58, 59) });
  // travellers attacking
  if (t > 52.6 && t < 59) {
    g.save();
    for (let i = 0; i < 46; i++) {
      const an = (i / 46) * TAU + R(i, 61) * 0.2, arrive = 52.8 + R(i, 62) * 1.6;
      if (i && an > Math.PI * 0.3 && an < Math.PI * 0.7) continue;   // keep the bottom clear for the terms
      let rr = lerp(900, ER + 150 + 10 * Math.sin(t * 8 + i), E.outCubic(lin(t, arrive - 0.2, arrive + 0.9)));
      let col = C.cyan, al = win(t, 52.6, 59, 0.3);
      if (i === 0) { col = C.gold; if (t > 55.0) rr = lerp(ER + 150, 147 * OS * 0.93, E.inOutCubic(lin(t, 55.0, 56.6))); al = 1 - st(t, 58.3, 58.8); }   // head in, tail stays outside
      else if (t > 57.3) { rr += (t - 57.3) * 260; al *= 1 - lin(t, 57.3, 58.5); }
      const x = EC[0] + Math.cos(an) * rr, y = EC[1] + Math.sin(an) * rr;
      if (i === 0) { g.save(); g.filter = 'sepia(1) saturate(5) hue-rotate(-12deg) brightness(1.15) drop-shadow(0 0 10px #FFC46B)'; spermPic(g, x, y, an + Math.PI, 160, t, i, al, null); g.restore(); }
      else spermPic(g, x, y, an + Math.PI, 120, t, i, al, null);
    }
    g.restore();
  }
  if (t > 56.4 && t < 58.8) { const fa = M.bump(t, 56.7, 0.6) + 0.4 * st(t, 56.6, 57.0) * (1 - st(t, 58.2, 58.8)); const a0 = R(0, 61) * 0.2; dot(g, EC[0] + Math.cos(a0) * 147 * OS * 0.93, EC[1] + Math.sin(a0) * 147 * OS * 0.93, 12, C.gold, fa, 4); }
  // gate closes: shock ring
  const sh = lin(t, 57.25, 58.4);
  if (sh > 0 && sh < 1) { g.strokeStyle = rgba(C.white, (1 - sh) * 0.9); g.lineWidth = 10 * (1 - sh) + 2; g.shadowColor = C.white; g.shadowBlur = 40; g.beginPath(); g.arc(EC[0], EC[1], ER + 53 + sh * 260, 0, TAU); g.stroke(); g.shadowBlur = 0; }
  g.restore();
  term(g, t, 43.0, 47.2, 'ЯЙЦЕКЛЕТКА', 'ооцит · самая крупная клетка тела, ~0,1 мм', 540, 560, C.gold, { size: 72 });
  title(g, t, 47.4, 53.0, [['КРЕПОСТЬ', C.white], ['ИЗ ТРЁХ СТЕН', C.gold]], 420, 76);
  term(g, t, 49.6, 51.1, 'ЛУЧИСТЫЙ ВЕНЕЦ', 'corona radiata · фолликулярные клетки', 540, 1345, C.rose, { size: 54 });
  term(g, t, 51.0, 52.2, 'БЛЕСТЯЩАЯ ОБОЛОЧКА', 'zona pellucida', 540, 1345, C.cyan, { size: 54 });
  term(g, t, 52.1, 53.4, 'МЕМБРАНА', 'плазматическая мембрана клетки', 540, 1345, C.gold, { size: 54 });
  title(g, t, 53.2, 56.0, [['СОТНИ ПЫТАЛИСЬ', C.white]], 420, 76);
  title(g, t, 55.0, 56.1, [['ПРОШЁЛ ОДИН', C.gold]], 515, 76);
  title(g, t, 56.3, 58.8, [['ВОРОТА ЗАКРЫЛИСЬ', C.white]], 420, 76);
  term(g, t, 54.4, 56.4, 'АКРОСОМНАЯ РЕАКЦИЯ', 'ферменты головки растворяют оболочки', 540, 1345, C.gold, { size: 50 });
  term(g, t, 56.5, 58.7, 'ВХОДИТ ГОЛОВКА', 'в ней ядро: 23 хромосомы отца', 540, 1345, C.gold, { size: 50 });
  // 23 + 23
  if (t > 58.6) {
    const a2 = st(t, 58.6, 59.4);
    background(g, t, 0); g.globalAlpha = 1;
    g.save(); g.globalAlpha = a2; g.fillStyle = 'rgba(40,18,40,0.0)';
    const glow = g.createRadialGradient(540, 980, 0, 540, 980, 520); glow.addColorStop(0, 'rgba(255,190,140,0.30)'); glow.addColorStop(1, 'rgba(255,190,140,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    const m = E.inOutCubic(lin(t, 60.4, 61.4));
    for (let s = 0; s < 2; s++) for (let i = 0; i < 23; i++) {
      const col = s ? C.gold : C.rose, cx0 = s ? 760 : 320, gx = cx0 + ((i % 5) - 2) * 44, gy = 980 + (Math.floor(i / 5) - 2) * 62;
      const an = (i * 2 + s) / 46 * TAU, tx = 540 + Math.cos(an) * (110 + 40 * (i % 3)), ty = 980 + Math.sin(an) * (110 + 40 * (i % 3));
      const x = lerp(gx, tx, m), y = lerp(gy, ty, m), r = (R(i, 71 + s) - 0.5) * 1.2 + m * an;
      const k = E.outBack(lin(t, 59.1 + i * 0.02 + s * 0.3, 59.5 + i * 0.02 + s * 0.3));
      if (k <= 0) continue;
      g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = 16;
      g.beginPath(); g.moveTo(-6, -20); g.lineTo(6, 20); g.moveTo(6, -20); g.lineTo(-6, 20); g.stroke(); g.restore();
    }
    g.restore();
    title(g, t, 59.0, 61.0, [['23 + 23', C.white]], 520, 110);
    title(g, t, 61.1, 62.1, [['= 46', C.gold]], 520, 110);
    term(g, t, 59.3, 62.1, '23 ОТ МАМЫ · 23 ОТ ПАПЫ', null, 540, 1300, C.white, { size: 44 });
    term(g, t, 62.2, 65.3, 'ЗИГОТА', 'первая клетка нового человека', 540, 1290, C.gold, { size: 54 });
    title(g, t, 62.2, 65.3, [['ТАК ПОЯВИЛСЯ', C.white], ['ТЫ', C.gold]], 420, 92);
    if (t > 61.8) dot(g, 540, 980, 26 + 6 * beatK(t), C.gold, st(t, 61.8, 62.6) * (1 - st(t, 65.0, 65.5)), 5);
  }
}

// CHAPTER 3 — home
const TUBE_Y = 980;
function tubeWalls(g, t, a) {   // ciliated epithelium of the tube (BioRender cilia.png 958x302, cilia on top)
  const im = IMG.cilia; if (!im) return;
  g.save(); g.globalAlpha = a;
  const sc = 0.7, w = im.width * sc, h = im.height * sc;
  for (const sg of [-1, 1]) {
    g.save(); g.translate(0, TUBE_Y + sg * 215); if (sg < 0) g.scale(1, -1);
    for (let x = -60; x < W; x += w - 4) g.drawImage(im, x, 0, w, h);
    // beating cilia shimmer
    for (let x = 0; x < W; x += 18) { const ph = Math.sin(t * 7 - x * 0.05); g.strokeStyle = 'rgba(255,230,250,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 4); g.quadraticCurveTo(x + 5 * ph, -10, x + 11 * ph, -20); g.stroke(); }
    g.restore();
  }
  g.restore();
}
function morula(g, x, y, n, t, a, r0 = 70) {   // cleavage stages: BioRender images (4 cells drawn in their style)
  const w = r0 * 2.9;
  g.save(); g.globalAlpha = a;
  const gl = g.createRadialGradient(x, y, r0 * 0.5, x, y, r0 * 2.4); gl.addColorStop(0, 'rgba(255,220,180,0.25)'); gl.addColorStop(1, 'rgba(255,220,180,0)'); g.fillStyle = gl; g.fillRect(x - r0 * 3, y - r0 * 3, r0 * 6, r0 * 6);
  if (n === 1) pic(g, 'oocyte', x, y, w * 1.25);
  else if (n === 2) pic(g, 'twocell', x, y, w);
  else if (n === 8) pic(g, 'morula', x, y, w);
  else {
    const R0 = w / 2 * 0.97;
    g.fillStyle = '#F6E6D2'; g.strokeStyle = '#C9A98F'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, R0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#FBF1E4'; g.beginPath(); g.arc(x, y, R0 * 0.9, 0, TAU); g.fill();
    for (const [px, py] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cx = x + px * R0 * 0.38, cy = y + py * R0 * 0.38, cr = R0 * 0.42;
      const gr = g.createRadialGradient(cx - cr * 0.3, cy - cr * 0.3, 2, cx, cy, cr); gr.addColorStop(0, '#FFF6EA'); gr.addColorStop(1, '#EED9BF');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, cr, 0, TAU); g.fill(); g.strokeStyle = '#C9A98F'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#E2CBAE'; g.beginPath(); g.arc(cx, cy, cr * 0.28, 0, TAU); g.fill(); g.strokeStyle = '#BFA184'; g.lineWidth = 2; g.stroke();
    }
  }
  g.restore();
}
const WALL_Y = 880;
// uteruswall.png 563x533 (wedge: endometrium with glands inside, myometrium, perimetrium outside) at scale WS around (540, WC)
const WS = 1.2, WC = 880, wp = ([x, y]) => [540 + (x - 281) * WS, WC + (y - 266) * WS];
function wall(g, t, a, em = [0, 0, 0]) {
  const im = IMG.uteruswall; if (!im || a <= 0) return;
  g.save(); g.globalAlpha = a;
  const gl = g.createRadialGradient(540, WC, 80, 540, WC, 560); gl.addColorStop(0, rgba(C.rose, 0.25)); gl.addColorStop(1, rgba(C.rose, 0)); g.fillStyle = gl; g.fillRect(0, WC - 600, W, 1200);
  const k = 1 + 0.03 * E.outCubic(lin(t, 77.8, 83));
  g.translate(540, WC); g.scale(k, k); g.drawImage(im, -281 * WS, -266 * WS, im.width * WS, im.height * WS);
  g.restore();
}
function sceneHome(g, t) {
  background(g, t);
  const ta = 1 - st(t, 77.6, 78.4);
  if (ta > 0) {
    tubeWalls(g, t, ta * st(t, 65.5, 66.4));
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 60; i++) { const x = (R(i, 81) * W + (t - 65) * (40 + 30 * R(i, 82))) % W, y = TUBE_Y + (R(i, 83) - 0.5) * 360; g.fillStyle = rgba(C.white, 0.2); g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); }
    g.restore();
    const n = t < 75.0 ? 1 : t < 75.8 ? 2 : t < 76.7 ? 4 : 8;
    const x = lerp(260, 820, E.inOutSine(lin(t, 66, 77.6)));
    const pop = Math.max(M.bump(t, 75.05, 0.18), M.bump(t, 75.85, 0.18), M.bump(t, 76.75, 0.18));
    morula(g, x, TUBE_Y + 35 + Math.sin(t * 1.2) * 10, n, t, ta, 74 * (1 + 0.08 * pop));
    const day = Math.max(1, Math.min(5, 1 + Math.floor(4 * lin(t, 69.5, 73.0))));
    const stage = n === 1 ? 'ЗИГОТА' : n === 8 ? 'МОРУЛА' : 'ДРОБЛЕНИЕ';
    badge(g, t, 67.0, 77.6, `ДЕНЬ ${day} · ${stage}`, 380);
    title(g, t, 74.8, 77.6, [[n === 1 ? '' : n === 2 ? '2' : n === 4 ? '2 · 4' : '2 · 4 · 8', C.gold]], 505, 88);
    term(g, t, 70.3, 73.6, 'РЕСНИЧКИ ТРУБЫ', 'несут клетку к матке', 540, 828, C.rose, { size: 48 });
  }
  if (t > 77.6) {
    const wa = st(t, 77.8, 78.6) * (1 - st(t, 82.9, 83.6));
    wall(g, t, wa);
    title(g, t, 78.0, 82.8, [['СТЕНКА МАТКИ', C.white], ['ТРИ СЛОЯ', C.rose]], 420, 76);
    term(g, t, 80.2, 82.9, 'ЭНДОМЕТРИЙ', 'слизистый, внутри', 185, 1300, C.rose, { anchor: wp([175, 400]), size: 42 });
    term(g, t, 81.1, 82.9, 'МИОМЕТРИЙ', 'мышечный, в центре', 540, 1300, C.red, { anchor: wp([385, 330]), size: 42 });
    term(g, t, 81.7, 82.9, 'ПЕРИМЕТРИЙ', 'серозный, снаружи', 895, 1300, C.violet, { anchor: wp([508, 300]), size: 42 });
    // day 7: the blastocyst implants into the endometrium (BioRender implant.png 867x496)
    if (t > 82.9) {
      const ia = st(t, 83.0, 83.8), k = E.outCubic(lin(t, 83.0, 87.4));
      g.save(); g.globalAlpha = ia; M.zoomAbout(g, 1 + 0.06 * k, 540, 980);
      const gl = g.createRadialGradient(540, 960, 60, 540, 960, 600); gl.addColorStop(0, rgba(C.gold, 0.22)); gl.addColorStop(1, rgba(C.gold, 0)); g.fillStyle = gl; g.fillRect(0, 400, W, 1200);
      pic(g, 'implant', 540, 980, 1000);
      // roots: trophoblast glowing where it invades (image blastocyst base ~ (430, 330) -> screen)
      const rk = E.outCubic(lin(t, 84.1, 86.4)), bx = 540 + (433 - 433.5) * 1.153, by = 980 + (300 - 248) * 1.153;
      for (let i = 0; i < 9; i++) {
        const an = Math.PI * (0.2 + 0.6 * i / 8), pts = [[bx + Math.cos(an) * 70, by + Math.sin(an) * 30]];
        for (let q = 1; q <= 5; q++) pts.push([pts[0][0] + Math.cos(an) * q * 24 * rk + Math.sin(q * 1.7 + i) * 8, pts[0][1] + Math.sin(an) * q * 22 * rk]);
        if (rk > 0) stroke(g, pts, C.gold, 3.5 - i % 2, 0.9 * rk, 18);
      }
      g.restore();
      badge(g, t, 83.0, 87.3, 'ДЕНЬ 7', 380);
      title(g, t, 84.1, 87.3, [['ПУСТИЛ КОРНИ', C.gold]], 520, 80);
      term(g, t, 83.2, 87.3, 'БЛАСТОЦИСТА', null, 540, 640, C.gold, { size: 44 });
      term(g, t, 84.6, 87.3, 'ИМПЛАНТАЦИЯ', 'бластоциста врастает в эндометрий', 540, 1330, C.rose, { size: 46 });
    }
  }
}

// CHAPTER 4 — building
const LAYERS = [[C.cyan, 'ЭКТОДЕРМА'], [C.red, 'МЕЗОДЕРМА'], [C.yel, 'ЭНТОДЕРМА']];
function sceneBuild(g, t) {
  background(g, t);
  title(g, t, 87.6, 89.3, [['НАЧАЛАСЬ', C.white], ['СТРОЙКА', C.gold]], 920, 110);
  // three germ layers 89..105 (BioRender germdisc.png 590x406: ectoderm blue y~115, mesoderm pink y~195, endoderm yellow y~275)
  const la = st(t, 88.6, 89.6) * (1 - st(t, 105.2, 106.0));
  if (la > 0) {
    const mv = E.inOutCubic(lin(t, 96.4, 97.4));
    const dw = lerp(640, 400, mv), dx = 540, dy = lerp(1000, 610, mv), ds = dw / 240;   // round disc: germdisc.png cut to a circle r 120 around (295, 195)
    const split = E.outBack(lin(t, 91.2, 92.2), 1.4);
    g.save(); g.globalAlpha = la;
    const gl = g.createRadialGradient(dx, dy, 40, dx, dy, dw * 0.7); gl.addColorStop(0, rgba(C.violet, 0.25)); gl.addColorStop(1, rgba(C.violet, 0)); g.fillStyle = gl; g.fillRect(0, dy - 600, W, 1200);
    const im = IMG.germdisc, sp = 0.97 + 0.03 * split;
    if (im) {
      g.save(); g.beginPath(); g.arc(dx, dy, dw / 2 * sp, 0, TAU); g.clip();
      const k = ds * sp * 1.04; g.drawImage(im, dx - 295 * k, dy - 195 * k, im.width * k, im.height * k); g.restore();
      g.strokeStyle = rgba(C.gold, 0.8); g.lineWidth = 4; g.shadowColor = C.gold; g.shadowBlur = 24; g.beginPath(); g.arc(dx, dy, dw / 2 * sp, 0, TAU); g.stroke(); g.shadowBlur = 0;
    }
    g.restore();
    LAYERS.forEach(([col, name], i) => {
      const y = dy + ([115, 195, 275][i] - 195) * ds * 1.04, tt = [93.3, 94.7, 95.8][i];
      const a2 = win(t, tt - 0.1, 96.6, 0.3); if (a2 <= 0) return;
      g.save(); g.globalAlpha = la * a2; g.font = LF(48, 700); const tw = g.measureText(name).width + 50;
      g.fillStyle = 'rgba(3,22,15,0.78)'; M.rrect(g, dx - tw / 2, y - 42, tw, 60, 30); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
      txt(g, name, dx, y + 4, LF(48, 700), col, 'center', 1); g.restore();
    });
    badge(g, t, 89.4, 96.4, '3 НЕДЕЛЯ · ГАСТРУЛЯЦИЯ', 380);
    g.save(); g.globalAlpha = la * win(t, 89.6, 96.4, 0.4) * (1 - mv); txt(g, 'зародышевый диск', 540, 1000 + dw / 2 + 45, IF(30, 800), C.dim, 'center', 4); g.restore();
    title(g, t, 91.3, 96.4, [['ТРЁХСЛОЙНЫЙ', C.gold]], 560, 84);
    // what each layer builds: three columns under the disc
    const cols = [[97.9, 0, 190, 'МОЗГ · КОЖА', 'нервная система'], [100.2, 1, 540, 'СЕРДЦЕ · КОСТИ', 'мышцы, кровь'], [102.5, 2, 890, 'ЛЁГКИЕ', 'кишечник, печень']];
    for (const [t0, i, x, name, more] of cols) {
      const k = E.outCubic(lin(t, t0, t0 + 0.8)); if (k <= 0) continue;
      const col = LAYERS[i][0], y0 = dy + ([115, 195, 275][i] - 195) * ds * 1.04;
      g.save(); g.globalAlpha = la; g.setLineDash([2, 12]); stroke(g, [[lerp(dx, x, 0.75), y0], [x, lerp(y0, 800, k)], [x, lerp(y0, 815, k)]], col, 4, 0.9, 10); g.setLineDash([]); g.restore();
      const a = la * k, pop = (d) => E.outBack(lin(t, t0 + d, t0 + d + 0.6));
      g.save(); g.globalAlpha = a;
      if (i === 0) { pic(g, 'brain', x, 995, 280 * pop(0)); pic(g, 'skin', x, 1200, 170 * pop(0.4)); }
      if (i === 1) { const b = 1 + 0.06 * beatK(t); pic(g, 'heart', x, 1000, 200 * pop(0) * b); pic(g, 'bone', x, 1215, 62 * pop(0.4), Math.PI / 2); }
      if (i === 2) { const b = 1 + 0.05 * Math.sin(t * 2.2); pic(g, 'lungs', x, 1070, 250 * pop(0) * b); }
      g.restore();
      g.save(); g.globalAlpha = a; txt(g, LAYERS[i][1], x, 845, IF(24, 800), col, 'center', 3); txt(g, name, x, 1320, IF(28, 800), col, 'center', 3); txt(g, more, x, 1358, IF(24, 700), C.dim, 'center', 2); g.restore();
    }
  }
  // three membranes 105.9..112.6
  if (t > 105.4) {
    const a = st(t, 105.6, 106.6) * (1 - st(t, 112.2, 112.8)), cx = 540, cy = 900;
    const rings = [[340, C.rose, 'ДЕЦИДУАЛЬНАЯ', 108.4, 'отпадающая оболочка матки'], [270, C.violet, 'ХОРИОН', 109.5, 'из него вырастет плацента'], [190, C.cyan, 'АМНИОН', 110.3, 'пузырь с околоплодными водами']];
    rings.forEach(([r, col, name, t0, sub], i) => {
      const k = E.outCubic(lin(t, 106.2 + i * 0.25, 107.2 + i * 0.25)), em = M.bump(t, t0 + 0.3, 0.8);
      g.save(); g.globalAlpha = a * k;
      g.fillStyle = rgba(col, 0.07 + 0.08 * em); g.beginPath(); g.arc(cx, cy, r * k, 0, TAU); g.fill();
      g.strokeStyle = col; g.lineWidth = 4 + 4 * em; g.shadowColor = col; g.shadowBlur = 20 + 30 * em; g.beginPath(); g.arc(cx, cy, r * k, 0, TAU); g.stroke();
      if (i === 1) for (let q = 0; q < 40; q++) { const an = q / 40 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(an) * r * k, cy + Math.sin(an) * r * k); g.lineTo(cx + Math.cos(an) * (r + 18) * k, cy + Math.sin(an) * (r + 18) * k); g.stroke(); }
      g.restore();
      term(g, t, t0 - 0.1, i === 2 ? 112.3 : rings[i + 1][3] - 0.1, name, sub, 540, 1335, col, { size: 54 });
    });
    pic(g, 'embryo4w', cx, cy, 210, a);
    title(g, t, 106.8, 112.3, [['ТРИ ОБОЛОЧКИ', C.white]], 420, 76);
  }
}

// CHAPTER 5 — the heart
// embryo5w.png 416x572, its heart at (225, 270)
function sceneHeart(g, t) {
  background(g, t, 0.6 * (1 - st(t, 112.6, 113.4)) + 0.6 * st(t, 116.2, 117.5));
  const beat = t >= 116.2 ? Math.exp(-(((t - 116.2) % 0.6)) * 7) : 0;
  const first = M.bump(t, 116.25, 0.3);
  // the embryo, its heart starts (day 22)
  if (t < 118.6) {
    const a = st(t, 112.8, 113.8) * (1 - st(t, 118.0, 118.6)), ew = 460, es = ew / 416, ex = 540, ey = 930;
    const hx = ex + (225 - 208) * es, hy = ey + (270 - 286) * es;
    g.save(); g.globalAlpha = a * (0.55 + 0.45 * st(t, 116.1, 116.6));
    const gl = g.createRadialGradient(hx, hy, 10, hx, hy, 520); gl.addColorStop(0, rgba(C.red, 0.10 + 0.25 * beat)); gl.addColorStop(1, rgba(C.red, 0)); g.fillStyle = gl; g.fillRect(0, 300, W, 1300);
    pic(g, 'embryo5w', ex, ey, ew);
    g.restore();
    if (t > 116.1) dot(g, hx, hy, 16 + 22 * beat + 30 * first, C.red, a * (0.35 + 0.5 * beat), 3);
    if (first > 0) { g.fillStyle = rgba(C.white, first * 0.2); g.fillRect(0, 0, W, H); }
    for (let k = 0; k < 4; k++) {
      const tb = t - 116.2 - k * 0.6; if (tb < 0 || tb > 1.4) continue;
      g.strokeStyle = rgba(C.red, (1 - tb / 1.4) * 0.6 * a); g.lineWidth = 4; g.beginPath(); g.arc(hx, hy, 40 + tb * 420, 0, TAU); g.stroke();
    }
    badge(g, t, 113.4, 118.3, 'ДЕНЬ 22', 380);
    title(g, t, 116.4, 118.3, [['ПЕРВЫЙ УДАР', C.red]], 520, 84);
    term(g, t, 116.6, 118.3, 'СЕРДЕЧНАЯ ТРУБКА', 'сердце эмбриона пока ещё трубка', 540, 1310, C.red, { size: 46 });
  }
  // ...and it has never stopped since: the heart, beating
  if (t > 117.9 && t < 120.5) {
    const a = win(t, 118.0, 120.4, 0.35), b = 1 + 0.07 * beat + 0.03 * Math.exp(-Math.max(0, ((t - 116.2) % 0.6) - 0.18) * 9) * (((t - 116.2) % 0.6) > 0.18 ? 1 : 0);
    g.save(); g.globalAlpha = a;
    const gl = g.createRadialGradient(540, 980, 40, 540, 980, 560); gl.addColorStop(0, rgba(C.red, 0.20 + 0.25 * beat)); gl.addColorStop(1, rgba(C.red, 0)); g.fillStyle = gl; g.fillRect(0, 300, W, 1300);
    g.translate(540, 980); g.scale(b, b); pic(g, 'heart', 0, 0, 470); g.restore();
    title(g, t, 118.2, 120.4, [['НЕ ОСТАНОВИЛОСЬ', C.white], ['НИ РАЗУ', C.red]], 430, 66);
    { const a2 = win(t, 118.6, 120.4, 0.3); if (a2 > 0) { g.save(); g.globalAlpha = a2; txt(g, '~100 000 УДАРОВ В СУТКИ', W / 2, 600, IF(30, 800), C.dim, 'center', 4); g.restore(); } }
  }
  // heart line across the bottom
  if (t > 118.0 && t < 120.5) {
    const a = st(t, 118.0, 118.4) * (1 - st(t, 120.0, 120.5));
    const pts = []; for (let x = 0; x <= W; x += 8) { const tt = t - (W - x) / 600; const ph = tt >= 116.2 ? ((tt - 116.2) % 0.6) : 9; const v = ph < 0.08 ? -Math.sin(ph / 0.08 * Math.PI) * 90 : ph < 0.16 ? Math.sin((ph - 0.08) / 0.08 * Math.PI) * 40 : 0; pts.push([x, 1340 + v]); }
    g.save(); g.globalAlpha = a; g.strokeStyle = C.red; g.lineWidth = 4; g.shadowColor = C.red; g.shadowBlur = 16; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
  }
  // montage: hands, face, three trimesters
  if (t > 120.3 && t < 122.4) {
    const a = win(t, 120.3, 122.4, 0.2), k = E.outCubic(lin(t, 120.3, 121.2));
    g.save(); g.globalAlpha = a; const gl = g.createRadialGradient(540, 1000, 40, 540, 1000, 480); gl.addColorStop(0, rgba(C.gold, 0.22)); gl.addColorStop(1, rgba(C.gold, 0)); g.fillStyle = gl; g.fillRect(0, 400, W, 1200); g.restore();
    pic(g, 'hand', 540, 1020 + (1 - k) * 40, 400 * (0.92 + 0.08 * k), a);
    title(g, t, 120.6, 122.4, [['РУКИ', C.gold]], 560, 84);
    term(g, t, 120.7, 122.4, 'ЗАЧАТКИ КОНЕЧНОСТЕЙ', 'с 4–5-й недели', 540, 1340, C.white, { size: 42 });
  }
  if (t > 122.3 && t < 123.7) {
    const a = win(t, 122.3, 123.7, 0.2), k = E.outCubic(lin(t, 122.3, 123.2));
    g.save(); g.globalAlpha = a; const gl = g.createRadialGradient(540, 1000, 40, 540, 1000, 480); gl.addColorStop(0, rgba(C.gold, 0.22)); gl.addColorStop(1, rgba(C.gold, 0)); g.fillStyle = gl; g.fillRect(0, 400, W, 1200); g.restore();
    pic(g, 'fetusface', 540, 1030 + (1 - k) * 40, 400 * (0.92 + 0.08 * k), a);
    title(g, t, 122.5, 123.7, [['ЛИЦО', C.gold]], 560, 84);
    term(g, t, 122.6, 123.7, 'К 12-Й НЕДЕЛЕ', 'лицо, глаза и уши', 540, 1340, C.white, { size: 42 });
  }
  if (t > 123.5) {
    const a = win(t, 123.5, 125.8, 0.25);
    [['I', 'embryo8w', 190], ['II', 'fetus12w', 230], ['III', 'pregnant', 250]].forEach(([s, k0, w], i) => {
      const k = E.outBack(lin(t, 123.6 + i * 0.28, 124.0 + i * 0.28)); if (k <= 0) return;
      g.save(); g.globalAlpha = a; g.translate(200 + i * 340, 0);
      pic(g, k0, 0, 930, w * k);
      g.save(); g.translate(0, 1230); g.scale(k, k); glowTxt(g, s, 0, 0, LF(150, 700), C.gold, 40); g.restore();
      txt(g, ['1–14 нед', '14–28 нед', '28–42 нед'][i], 0, 1300, IF(28, 800), C.white, 'center', 2); txt(g, ['органы', 'рост', 'созревание'][i], 0, 1340, IF(24, 700), C.dim, 'center', 2); g.restore();
    });
    title(g, t, 123.7, 125.8, [['ТРИ ТРИМЕСТРА', C.white]], 560, 76);
  }
}

// FINALE
function sceneFinal(g, t) {
  const light = st(t, 134.0, 138.6) * (1 - st(t, 146.4, 147.4));
  background(g, t);
  // recap: fetus + six triads around
  const fa = st(t, 125.9, 127.0) * (1 - st(t, 131.4, 132.2));
  if (fa > 0) {
    g.save(); g.globalAlpha = fa; const gl = g.createRadialGradient(540, 980, 40, 540, 980, 420); gl.addColorStop(0, rgba(C.gold, 0.25)); gl.addColorStop(1, rgba(C.gold, 0)); g.fillStyle = gl; g.fillRect(0, 500, W, 1000); g.restore();
    pic(g, 'pregnant', 540, 975, 280, fa);
    TRIADS.forEach(([, name], i) => {
      const an = -Math.PI / 2 + i / 6 * TAU, k = E.outBack(lin(t, 126.3 + i * 0.22, 126.8 + i * 0.22));
      if (k <= 0) return;
      const x = 540 + Math.cos(an) * 380, y = 960 + Math.sin(an) * 340;
      g.save(); g.globalAlpha = fa; g.translate(x, y); g.scale(k, k);
      g.strokeStyle = rgba(C.gold, 0.8); g.lineWidth = 3; g.shadowColor = C.gold; g.shadowBlur = 20; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.stroke(); g.shadowBlur = 0;
      glowTxt(g, '3', 0, 22, LF(62, 700), C.gold, 20); txt(g, name.replace('3 ', '').toUpperCase(), 0, 84, IF(24, 800), C.white, 'center', 2);
      g.restore();
    });
    title(g, t, 126.2, 131.6, [['ШЕСТЬ ТРОЕК', C.gold]], 420, 84);
  }
  // still not breathing -> a winner: the unborn face, then the newborn opening its eyes (131.8..137.6)
  const ea = st(t, 131.8, 132.6) * (1 - st(t, 136.4, 137.6));
  if (ea > 0) {
    const open = E.inOutCubic(lin(t, 133.0, 134.0)), z = 1 + 0.04 * lin(t, 131.8, 137.6);
    g.save(); g.globalAlpha = ea; const gl = g.createRadialGradient(540, 1000, 40, 540, 1000, 560); gl.addColorStop(0, rgba(C.gold, 0.25)); gl.addColorStop(1, rgba(C.gold, 0)); g.fillStyle = gl; g.fillRect(0, 400, W, 1200); g.restore();
    pic(g, 'fetusface', 540, 1010, 420 * z, ea * (1 - open));
    pic(g, 'newborn', 540, 1010, 600 * z, ea * open);
    title(g, t, 132.2, 135.4, [['ЕЩЁ НЕ УМЕЯ ДЫШАТЬ —', C.white], ['УЖЕ ПОБЕДИТЕЛЬ', C.gold]], 420, 66);
  }
  // light floods in
  if (light > 0) {
    const r = lerp(0, 1500, E.inOutSine(light));
    const gr = g.createRadialGradient(540, 1000, 0, 540, 1000, Math.max(1, r)); gr.addColorStop(0, 'rgba(255,246,232,1)'); gr.addColorStop(0.7, 'rgba(255,226,190,0.95)'); gr.addColorStop(1, 'rgba(255,226,190,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const ink = '#123D2C';
    if (t > 138.8 && t < 147) {
      const a = win(t, 139.3, 146.6, 0.5);
      if (a > 0) {
        g.save(); g.globalAlpha = a;
        ['САМОЕ ТРУДНОЕ', 'ТЫ УЖЕ', 'ПРОШЁЛ'].forEach((s, i) => { const k = E.outCubic(lin(t, 139.3 + i * 0.25, 140.1 + i * 0.25)); g.globalAlpha = a * k; txt(g, s, W / 2, 900 + i * 120 + (1 - k) * 30, LF(104, 700), i === 2 ? '#B5651D' : ink); });
        g.restore();
      }
    }
  }
  // end card: the closing quote + nick (no question), fade to black for the loop
  if (t > 146.6) {
    const k = (s0) => E.outCubic(lin(t, s0, s0 + 0.8));
    [['Всё остальное —', C.white], ['просто следующая', C.white], ['глава', C.gold]].forEach(([s0, col], i) => {
      const kk = k(146.9 + i * 0.35); if (kk <= 0) return;
      g.save(); g.globalAlpha = kk; glowTxt(g, s0, W / 2, 860 + i * 120 + (1 - kk) * 30, LF(92, 600, true), col, 26); g.restore();
    });
    const kn = k(148.4);
    if (kn > 0) { g.save(); g.globalAlpha = kn; g.fillStyle = C.gold; g.fillRect(W / 2 - 60, 1210, 120, 5); txt(g, '@aigerim.bioteacher', W / 2, 1300, IF(56, 800), C.white); g.restore(); }
  }
}

// ------------------------------------------------------------------ subtitles, tracker, chapter cards
const YO = { 'Все': 'Всё', 'Еще': 'Ещё', 'прошел': 'прошёл', 'прошел.': 'прошёл.', 'дошел.': 'дошёл.', 'трех': 'трёх', 'Ее': 'Её', 'вперёд,': 'вперёд,' };
function buildChunks(words) {
  const out = []; let cur = [];
  const flush = () => { if (cur.length) out.push(cur); cur = []; };
  words.forEach((w, i) => {
    let s = YO[w[2]] || w[2]; if (s === '-й') { if (cur.length) cur[cur.length - 1] = [cur[cur.length - 1][0], w[1], cur[cur.length - 1][2] + '-й', w[3]]; return; }
    if (s === '–') return;
    if (cur.length && (w[3] !== cur[0][3] || w[0] - cur[cur.length - 1][1] > 0.7)) flush();
    cur.push([w[0], w[1], s, w[3]]);
    const len = cur.map((c) => c[2]).join(' ').length;
    if (/[.,!?—]$/.test(s) && (len > 9 || /[.!?]$/.test(s)) || cur.length >= 4 || len > 20) flush();
  });
  flush();
  return out.map((c, i) => ({ t0: c[0][0] - 0.12, t1: c[c.length - 1][1] + 0.35, words: c }));
}
function subtitles(g, t, light = 0) {
  for (let i = 0; i < CHUNKS.length; i++) {
    const c = CHUNKS[i], nx = CHUNKS[i + 1];
    const t1 = nx ? Math.min(c.t1, nx.t0) : c.t1;
    if (t < c.t0 || t > t1) continue;
    const a = st(t, c.t0, c.t0 + 0.12) * (1 - st(t, t1 - 0.12, t1));
    g.save(); g.font = LF(58, 600, true);
    const strs = c.words.map((w) => w[2].replace(/[,]$/, ''));
    const sp = g.measureText(' ').width, ws = strs.map((s) => g.measureText(s).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
    const y = 1440; let x = W / 2 - tw / 2;
    const bg = g.createLinearGradient(0, y - 120, 0, y + 70); bg.addColorStop(0, 'rgba(2,13,8,0)'); bg.addColorStop(0.5, light > 0.5 ? 'rgba(255,240,225,0.0)' : 'rgba(2,13,8,0.55)'); bg.addColorStop(1, 'rgba(2,13,8,0)');
    g.globalAlpha = a; g.fillStyle = bg; g.fillRect(0, y - 120, W, 190);
    c.words.forEach((w, j) => {
      const said = t >= w[0], now = t >= w[0] && t <= w[1] + 0.05;
      const col = light > 0.5 ? (said ? '#123D2C' : 'rgba(18,61,44,0.45)') : now ? C.gold : said ? C.white : 'rgba(255,247,238,0.42)';
      g.shadowColor = now && light <= 0.5 ? C.gold : 'transparent'; g.shadowBlur = now ? 18 : 0;
      g.fillStyle = col; g.textAlign = 'left'; g.fillText(strs[j], x, y - (now ? 3 : 0)); x += ws[j] + sp;
    });
    g.restore();
  }
}
function tracker(g, t, light) {
  const show = st(t, 15.0, 15.8) * (1 - st(t, 125.6, 126.2)); if (show <= 0) return;
  g.save(); g.globalAlpha = show;
  for (let i = 0; i < 6; i++) {
    const x = W / 2 + (i - 2.5) * 62, y = 238, [t0] = TRIADS[i], on = st(t, t0, t0 + 0.3), pulse = M.bump(t, t0 + 0.15, 0.45);
    g.strokeStyle = on > 0 ? rgba(C.gold, 0.5 + 0.5 * on) : 'rgba(255,247,238,0.28)'; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, 22 + 8 * pulse, 0, TAU); g.stroke();
    if (on > 0) { g.globalAlpha = show * on; g.fillStyle = rgba(C.gold, 0.18 + 0.4 * pulse); g.fill(); glowTxt(g, '3', x, y + 11, LF(30, 700), C.gold, 10 + 30 * pulse); g.globalAlpha = show; }
  }
  // the earned triad's name floats briefly
  for (const [t0, name] of TRIADS) { const a = win(t, t0 + 0.1, t0 + 2.2, 0.3); if (a > 0) { g.globalAlpha = show * a; txt(g, name.toUpperCase(), W / 2, 306, IF(26, 800), C.gold, 'center', 5); g.globalAlpha = show; } }
  g.restore();
}
function chapterCard(g, t) {
  for (const [t0, , num, name] of CH) {
    const a = win(t, t0 - 0.1, t0 + 1.9, 0.35); if (a <= 0) continue;
    g.save(); g.fillStyle = `rgba(2,13,8,${0.65 * a})`; g.fillRect(0, 0, W, H);
    g.globalAlpha = a; const k = E.outCubic(lin(t, t0, t0 + 0.8));
    txt(g, num, W / 2, 900, IF(34, 800), C.dim, 'center', 12);
    glowTxt(g, name, W / 2, 1030 + (1 - k) * 30, LF(124, 700), C.white, 40, 'center', 6);
    g.fillStyle = C.gold; g.fillRect(W / 2 - 70 * k, 1080, 140 * k, 4);
    g.restore();
  }
}

// ------------------------------------------------------------------ cover
function drawCover(g) {
  background(g, 30);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 56; i++) { const an = (i / 56) * TAU, rr = 400 + R(i, 91) * 70; traveller(g, EC[0] + Math.cos(an) * rr, EC[1] + 80 + Math.sin(an) * rr, an + Math.PI, 3 + i * 0.1, i, i === 0 ? C.gold : C.cyan, 0.9, 1.4); }
  g.restore();
  g.save(); g.translate(0, 80); egg(g, 50, 1, { show: [1, 1, 1], em: [0.4, 0.4, 0.4], closed: 0 }); g.restore();
  for (const [y0, y1] of [[0, 700], [1380, H]]) { const gr = g.createLinearGradient(0, y0, 0, y1); const top = y0 === 0; gr.addColorStop(top ? 0 : 1, 'rgba(2,13,8,0.9)'); gr.addColorStop(top ? 0.75 : 0.25, 'rgba(2,13,8,0.6)'); gr.addColorStop(top ? 1 : 0, 'rgba(2,13,8,0)'); g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); }
  glowTxt(g, 'ПРАВИЛО', W / 2, 420, LF(130, 700), C.white, 40);
  glowTxt(g, 'ТРЁХ', W / 2, 570, LF(150, 700), C.gold, 50);
  txt(g, 'путешествие, которое ты прошёл,', W / 2, 1530, LF(50, 600, true), C.white);
  txt(g, 'но не помнишь', W / 2, 1600, LF(50, 600, true), C.gold);
}

// ------------------------------------------------------------------ film
M.film({
  fonts: [LF(80, 700), LF(60, 600, true), LF(60, 600), IF(40, 700), IF(40, 800)],
  hits: HITS,
  samples: (t) => 3,
  images: Object.fromEntries(BR.map((k) => [k, `assets/br/${k}.png`])),
  async init(ctx, img) {
    IMG = img;
    await Promise.all([LF(80, 700), LF(60, 600, true), LF(60, 600), IF(40, 800), IF(40, 700)].map((f) => document.fonts.load(f, 'ЖжЁё—«»')));
    VOICE = await (await fetch('voice.json')).json();
    CHUNKS = buildChunks(VOICE.words);
    BG = buildBG();
    BLOOM = mk(W / 4, H / 4);
    GRAIN = mk(512, 512); const gc = GRAIN.getContext('2d'); const id = gc.createImageData(512, 512); const rnd = M.mulberry32(7);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (rnd() - 0.5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    gc.putImageData(id, 0, 0);
  },
  draw(g, u, tn) {
    if (COVER) { drawCover(g); return; }
    const t = OLD(tn);   // scenes run on the v1 timeline
    if (tn < 18.0) sceneHook(g, tn);
    else if (t < 40.6) sceneRoad(g, t);
    else if (t < 65.5) sceneFortress(g, t);
    else if (t < 87.5) sceneHome(g, t);
    else if (t < 112.6) sceneBuild(g, t);
    else if (t < 125.7) sceneHeart(g, t);
    else sceneFinal(g, t);
    const light = t > 125.7 ? st(t, 134.0, 138.6) * (1 - st(t, 146.4, 147.4)) : 0;
    tracker(g, t, light);
    subtitles(g, tn, light);
    // fade to black for the loop
    const fb = st(t, 151.6, 152.6); if (fb > 0) { g.fillStyle = `rgba(2,13,8,${fb})`; g.fillRect(0, 0, W, H); }
  },
  post(g, u, t) {
    // bloom: quarter-size blurred copy added back
    const b = BLOOM.getContext('2d'); b.clearRect(0, 0, BLOOM.width, BLOOM.height); b.filter = 'blur(6px)'; b.drawImage(g.canvas, 0, 0, BLOOM.width, BLOOM.height); b.filter = 'none';
    g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.45; g.drawImage(BLOOM, 0, 0, W, H); g.restore();
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.33, W / 2, H / 2, H * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (GRAIN) { const fr = Math.floor(t * 60); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.07; const ox = -Math.floor(R(fr, 111) * 512), oy = -Math.floor(R(fr, 112) * 512); for (let x = ox; x < W; x += 512) for (let y = oy; y < H; y += 512) g.drawImage(GRAIN, x, y); g.restore(); }
    // watermark on every frame
    g.save(); g.font = IF(36, 700); const wm = '@aigerim.bioteacher', ww = g.measureText(wm).width;
    g.fillStyle = 'rgba(3,22,15,0.55)'; M.rrect(g, W / 2 - ww / 2 - 44, 124, ww + 80, 58, 29); g.fill();
    g.strokeStyle = 'rgba(255,196,107,0.45)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = C.gold; g.beginPath(); g.arc(W / 2 - ww / 2 - 16, 153, 7, 0, TAU); g.fill();
    txt(g, wm, W / 2 - ww / 2 + 4, 166, IF(36, 700), C.white, 'left'); g.restore();
  },
});
