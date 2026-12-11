// «Правило трёх» — style «Ночное путешествие»: glowing particles on deep violet night, Lora serif.
// Pure function of time: window.seek(t) paints frame t. The voice-over is the author's own recording
// (release v11), cut by audio/voice.py; voice.json holds its word timings in film time, which drive the
// subtitles and every beat of the picture. Six triads are collected in the tracker under the nick.
import * as M from './lib/motion.js';
const { W, H, E, clamp, lerp, TAU, hash01 } = M;

const COVER = new URLSearchParams(location.search).has('cover');
const P = 0.8;                                     // 75 bpm grid (the heartbeat)
const LF = (s, w = 600, it = false) => `${it ? 'italic ' : ''}${w} ${Math.round(s)}px Lora`;
const IF = (s, w = 700) => `${w} ${Math.round(s)}px Inter`;
const C = { bg0: '#07040F', bg1: '#1B0F35', gold: '#FFC46B', cyan: '#7FE6FF', rose: '#FF6FA5', violet: '#B48CFF', red: '#FF5A5F', yel: '#FFE27A', white: '#FFF7EE', dim: 'rgba(255,247,238,0.55)' };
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
const HITS = HITS_S.map(([s, ...r]) => [s / P, ...r]);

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
    const ex = x + (align === 'left' ? -16 : align === 'right' ? 16 : 0), ey = y + 18;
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
    const x = R(i, 11) * n.width, y = R(i, 12) * n.height, r = 160 + R(i, 13) * 380, col = [C.violet, C.rose, '#5B2C6F', '#3A2C8F'][i % 4];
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

// ------------------------------------------------------------------ scenes
// HOOK 0..15 — darkness, heartbeat, a "3" breathes into view
function sceneHook(g, t) {
  background(g, t, st(t, 0.5, 4));
  const a = st(t, 0.6, 4.5) * (1 - st(t, 14.2, 15.0)), bk = beatK(t), flash = M.bump(t, 13.3, 0.5);
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const s = 1 + 0.025 * bk + 0.08 * flash + 0.04 * E.inOutSine(lin(t, 0, 14));
  g.translate(W / 2, 1000); g.scale(s, s);
  g.font = LF(760, 700); g.textAlign = 'center';
  g.shadowColor = flash > 0.05 ? C.gold : C.violet; g.shadowBlur = 60 + 40 * bk;
  g.lineWidth = 5; g.strokeStyle = rgba(flash > 0.05 ? C.gold : '#D9C2FF', 0.85); g.strokeText('3', 0, 260);
  g.globalAlpha = a * (0.10 + 0.25 * bk + 0.7 * st(t, 12.9, 13.4)); g.fillStyle = C.gold; g.fillText('3', 0, 260);
  g.restore();
  title(g, t, 13.5, 15.0, [['ПРАВИЛО ТРЁХ', C.gold]], 560, 80);
}

// CHAPTER 1 — the road
const MAP = (() => {
  const cx = 540;
  const uterus = [[cx - 70, 1190], [cx - 120, 1080], [cx - 175, 960], [cx - 180, 880], [cx - 120, 840], [cx, 860], [cx + 120, 840], [cx + 180, 880], [cx + 175, 960], [cx + 120, 1080], [cx + 70, 1190]];
  const canalL = [[cx - 70, 1190], [cx - 64, 1330], [cx - 80, 1500]], canalR = [[cx + 70, 1190], [cx + 64, 1330], [cx + 80, 1500]];
  const tubeL = [[cx - 170, 875], [cx - 260, 830], [cx - 340, 800], [cx - 400, 830], [cx - 410, 900]];
  const tubeR = tubeL.map(([x, y]) => [2 * cx - x, y]);
  const path = [[cx, 1500], [cx, 1300], [cx - 10, 1150], [cx - 60, 1000], [cx - 150, 890], [cx - 260, 835], [cx - 345, 815]];
  return { uterus, canalL, canalR, tubeL, tubeR, path };
})();
function drawMap(g, t, a, hi = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const m = MAP;
  // home: soft fill
  g.save(); g.beginPath(); pathCR(g, m.uterus, false); g.closePath(); g.fillStyle = rgba(C.rose, 0.06 + 0.1 * (hi.home || 0)); g.fill(); g.restore();
  stroke(g, m.uterus, C.rose, 4, 0.75 + 0.25 * (hi.home || 0), 20);
  stroke(g, m.canalL, C.violet, 4, 0.75 + 0.25 * (hi.road || 0)); stroke(g, m.canalR, C.violet, 4, 0.75 + 0.25 * (hi.road || 0));
  const tc = hi.tube ? C.gold : C.cyan;
  stroke(g, m.tubeL, tc, 4 + 3 * (hi.tube || 0), 0.8, 20); stroke(g, m.tubeR, C.cyan, 4, 0.8, 20);
  for (const sg of [-1, 1]) {   // fimbriae + ovaries
    const fx = 540 + sg * 410, fy = 900;
    for (let k = -2; k <= 2; k++) stroke(g, [[fx, fy], [fx + sg * (8 + 6 * Math.abs(k)), fy + 30 + k * 4], [fx + sg * k * 8, fy + 48]], C.cyan, 2.5, 0.6, 10);
    g.strokeStyle = rgba(C.violet, 0.7); g.lineWidth = 3; g.shadowColor = C.violet; g.shadowBlur = 14; g.beginPath(); g.ellipse(540 + sg * 330, 960, 58, 36, sg * 0.3, 0, TAU); g.stroke(); g.shadowBlur = 0;
  }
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
      g.save(); g.globalAlpha = ca; glowTxt(g, `${n} 000 000`, W / 2, 520, LF(118, 700), C.gold, 40); txt(g, 'ПУТНИКОВ СТАРТУЮТ', W / 2, 590, IF(32, 800), C.dim, 'center', 6); g.restore();
    }
  }
  // map 21.6..40.6: three spaces
  const ma = st(t, 21.6, 22.6) * (1 - st(t, 40.0, 40.6));
  if (ma > 0) {
    const hi = { road: M.bump(t, 24.5, 1.0), home: M.bump(t, 26.9, 1.0) + st(t, 38.6, 40), tube: st(t, 34.6, 35.6) };
    drawMap(g, t, ma, hi);
    g.save(); g.globalCompositeOperation = 'lighter';
    // travellers flowing up the road; many fade before the tube
    const alive = lerp(1, 0.012, E.inOutSine(lin(t, 34.0, 38.6)));
    for (let i = 0; i < 160; i++) {
      const sp = 0.05 + 0.03 * R(i, 41), k = ((R(i, 42) + (t - 21.6) * sp) % 1);
      const survive = R(i, 43) < alive || i === 7;
      const kk = survive ? k : Math.min(k, 0.25 + 0.5 * R(i, 44));
      const p = polyAt(MAP.path, kk), q = polyAt(MAP.path, kk + 0.01);
      const off = (R(i, 45) - 0.5) * 70 * (1 - kk * 0.8);
      const fade = survive ? 1 : (k > kk ? Math.max(0, 1 - (k - kk) * 12) : 1);
      traveller(g, p[0] + off, p[1], Math.atan2(q[1] - p[1], q[0] - p[0]), t, i, i === 7 ? C.gold : C.cyan, ma * fade * clamp(k * 8), 0.9);
    }
    g.restore();
    title(g, t, 22.6, 27.4, [['ТРИ ПРОСТРАНСТВА', C.white]], 420, 76);
    term(g, t, 24.1, 33.4, 'ДОРОГА', 'путь к матке', 760, 1290, C.violet, { anchor: [584, 1300], align: 'left', size: 54 });
    term(g, t, 25.3, 33.4, 'МЕСТО ВСТРЕЧИ', 'маточная труба', 300, 700, C.cyan, { anchor: [260, 830], align: 'center', size: 54 });
    term(g, t, 26.5, 33.4, 'ДОМ', 'матка', 690, 1010, C.rose, { size: 54 });
    // distance -> marathon
    if (t > 27.6 && t < 34.2) {
      const k = E.inOutCubic(lin(t, 27.8, 30.6)), a2 = win(t, 27.6, 34.2, 0.4);
      const pts = []; for (let q = 0; q <= 40; q++) pts.push(polyAt(MAP.path, q / 40 * k));
      g.save(); g.globalAlpha = a2; g.setLineDash([3, 14]); stroke(g, pts.map(([x, y]) => [x + 46, y]), C.gold, 5, 1, 16); g.setLineDash([]); g.restore();
      title(g, t, 28.0, 34.0, [['НЕСКОЛЬКО СМ', C.gold]], 420, 76);
      title(g, t, 31.3, 34.0, [['= МАРАФОН', C.white], ['ЧЕРЕЗ КОНТИНЕНТ', C.white]], 560, 64);
    }
    term(g, t, 35.7, 40.2, 'МАТОЧНАЯ ТРУБА', 'здесь происходит встреча', 330, 680, C.gold, { anchor: [300, 815], size: 54 });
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
const EC = [540, 900], ER = 230;
function egg(g, t, a, rings) {   // rings: [corona, zona, membrane] emphasis 0..1 ; closed 0..1
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const [ex, ey] = EC, br = 1 + 0.012 * Math.sin(t * 1.3);
  // corona radiata: beads of follicle cells
  const cr = rings.show[0];
  if (cr > 0) for (let i = 0; i < 150; i++) {
    const an = R(i, 51) * TAU + t * 0.02, rr = (ER + 70 + R(i, 52) * 70) * br, x = ex + Math.cos(an) * rr, y = ey + Math.sin(an) * rr;
    const push = rings.push ? rings.push(an) : 0;
    g.globalAlpha = a * cr * (0.55 + 0.45 * rings.em[0]);
    dot(g, x + Math.cos(an) * push, y + Math.sin(an) * push, 7 + 4 * R(i, 53), rings.closed > 0 ? M.mix(C.rose, C.white, rings.closed * 0.6) : C.rose, 0.8, 2.2);
  }
  // zona pellucida: glassy band
  g.globalAlpha = a * rings.show[1];
  const zc = M.mix(C.cyan, C.white, rings.closed);
  g.lineWidth = 46; g.strokeStyle = rgba(C.cyan, 0.10 + 0.18 * rings.em[1] + 0.25 * rings.closed); g.beginPath(); g.arc(ex, ey, (ER + 30) * br, 0, TAU); g.stroke();
  g.lineWidth = 3; g.shadowColor = C.cyan; g.shadowBlur = 20 + 30 * rings.closed; g.strokeStyle = zc;
  g.beginPath(); g.arc(ex, ey, (ER + 53) * br, 0, TAU); g.stroke(); g.beginPath(); g.arc(ex, ey, (ER + 7) * br, 0, TAU); g.stroke();
  g.shadowBlur = 0;
  // cell body
  g.globalAlpha = a;
  const gr = g.createRadialGradient(ex - 60, ey - 70, 20, ex, ey, ER * br);
  gr.addColorStop(0, 'rgba(255,214,170,0.95)'); gr.addColorStop(0.6, 'rgba(255,150,120,0.55)'); gr.addColorStop(1, 'rgba(180,90,160,0.35)');
  g.fillStyle = gr; g.beginPath(); g.arc(ex, ey, ER * br, 0, TAU); g.fill();
  for (let i = 0; i < 120; i++) { const an = R(i, 54) * TAU, rr = Math.sqrt(R(i, 55)) * ER * 0.92; g.fillStyle = 'rgba(255,240,215,0.35)'; g.beginPath(); g.arc(ex + Math.cos(an) * rr, ey + Math.sin(an) * rr, 2 + 3 * R(i, 56), 0, TAU); g.fill(); }
  // membrane
  g.globalAlpha = a * rings.show[2]; g.lineWidth = 3 + 3 * rings.em[2]; g.strokeStyle = M.mix('#FFE9C8', C.gold, rings.em[2]); g.shadowColor = C.gold; g.shadowBlur = 16 + 20 * rings.em[2];
  g.beginPath(); g.arc(ex, ey, ER * br, 0, TAU); g.stroke(); g.shadowBlur = 0;
  // nucleus
  g.globalAlpha = a * (rings.nucleus ?? 1); dot(g, ex + 40, ey - 30, 30, '#FFE6B0', 0.7, 2.2);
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
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const an = (i / 46) * TAU + R(i, 61) * 0.2, arrive = 52.8 + R(i, 62) * 1.6;
      let rr = lerp(900, ER + 150 + 10 * Math.sin(t * 8 + i), E.outCubic(lin(t, arrive - 0.2, arrive + 0.9)));
      let col = C.cyan, al = win(t, 52.6, 59, 0.3);
      if (i === 0) { col = C.gold; if (t > 55.0) rr = lerp(ER + 150, 30, E.inOutCubic(lin(t, 55.0, 56.6))); al = 1 - st(t, 56.4, 56.9); }
      else if (t > 57.3) { rr += (t - 57.3) * 260; al *= 1 - lin(t, 57.3, 58.5); }
      const x = EC[0] + Math.cos(an) * rr, y = EC[1] + Math.sin(an) * rr;
      traveller(g, x, y, an + Math.PI, t, i, col, al, 1.4);
    }
    g.restore();
  }
  // gate closes: shock ring
  const sh = lin(t, 57.25, 58.4);
  if (sh > 0 && sh < 1) { g.strokeStyle = rgba(C.white, (1 - sh) * 0.9); g.lineWidth = 10 * (1 - sh) + 2; g.shadowColor = C.white; g.shadowBlur = 40; g.beginPath(); g.arc(EC[0], EC[1], ER + 53 + sh * 260, 0, TAU); g.stroke(); g.shadowBlur = 0; }
  g.restore();
  term(g, t, 43.0, 47.2, 'ЯЙЦЕКЛЕТКА', 'самая крупная клетка тела', 540, 560, C.gold, { size: 72 });
  title(g, t, 47.4, 53.0, [['КРЕПОСТЬ', C.white], ['ИЗ ТРЁХ СТЕН', C.gold]], 420, 76);
  term(g, t, 49.6, 51.1, 'ЛУЧИСТЫЙ ВЕНЕЦ', null, 540, 1320, C.rose, { size: 54 });
  term(g, t, 51.0, 52.2, 'БЛЕСТЯЩАЯ ОБОЛОЧКА', null, 540, 1320, C.cyan, { size: 54 });
  term(g, t, 52.1, 53.4, 'МЕМБРАНА', null, 540, 1320, C.gold, { size: 54 });
  title(g, t, 53.2, 56.0, [['СОТНИ ПЫТАЛИСЬ', C.white]], 420, 76);
  title(g, t, 55.0, 56.1, [['ПРОШЁЛ ОДИН', C.gold]], 515, 76);
  title(g, t, 56.3, 58.8, [['ВОРОТА ЗАКРЫЛИСЬ', C.white]], 420, 76);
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
    title(g, t, 62.2, 65.3, [['ТАК ПОЯВИЛСЯ', C.white], ['ТЫ', C.gold]], 1200, 96);
    if (t > 61.8) dot(g, 540, 980, 26 + 6 * beatK(t), C.gold, st(t, 61.8, 62.6) * (1 - st(t, 65.0, 65.5)), 5);
  }
}

// CHAPTER 3 — home
const TUBE_Y = 980;
function tubeWalls(g, t, a) {
  g.save(); g.globalAlpha = a;
  for (const sg of [-1, 1]) {
    const pts = []; for (let x = -40; x <= W + 40; x += 60) pts.push([x, TUBE_Y + sg * (230 + 20 * Math.sin(x * 0.01 + t * 0.4))]);
    g.fillStyle = rgba(C.rose, 0.10); g.beginPath(); pathCR(g, pts); g.lineTo(W + 40, TUBE_Y + sg * 700); g.lineTo(-40, TUBE_Y + sg * 700); g.closePath(); g.fill();
    stroke(g, pts, C.rose, 4, 0.8, 16);
    for (let x = 0; x < W; x += 22) {   // cilia beating toward the uterus (to the right)
      const y = TUBE_Y + sg * (230 + 20 * Math.sin(x * 0.01 + t * 0.4)), ph = Math.sin(t * 7 - x * 0.05);
      g.strokeStyle = rgba(C.rose, 0.55); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6 * ph, y - sg * 22, x + 14 * ph, y - sg * 38); g.stroke();
    }
  }
  g.restore();
}
function morula(g, x, y, n, t, a, r0 = 70) {
  g.save(); g.globalAlpha = a;
  g.strokeStyle = rgba(C.cyan, 0.7); g.lineWidth = 3; g.shadowColor = C.cyan; g.shadowBlur = 16; g.beginPath(); g.arc(x, y, r0 + 14, 0, TAU); g.stroke(); g.shadowBlur = 0;
  const pos = { 1: [[0, 0]], 2: [[-0.5, 0], [0.5, 0]], 4: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]], 8: [[-0.6, -0.35], [0, -0.6], [0.6, -0.35], [-0.6, 0.35], [0, 0.6], [0.6, 0.35], [-0.2, 0], [0.25, 0.05]] }[n];
  const cr = r0 * (n === 1 ? 0.95 : n === 2 ? 0.52 : n === 4 ? 0.46 : 0.36);
  for (const [px, py] of pos) {
    const cx = x + px * r0 * 0.95, cy = y + py * r0 * 0.95;
    const gr = g.createRadialGradient(cx - cr * 0.3, cy - cr * 0.3, 2, cx, cy, cr);
    gr.addColorStop(0, 'rgba(255,225,180,0.95)'); gr.addColorStop(1, 'rgba(255,150,120,0.55)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, cr, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,240,220,0.8)'; g.lineWidth = 2; g.stroke();
  }
  g.restore();
}
const WALL_Y = 880;
function wall(g, t, a, em = [0, 0, 0]) {
  g.save(); g.globalAlpha = a;
  const bands = [[WALL_Y, 150, C.rose, 'endo'], [WALL_Y + 150, 260, C.red, 'myo'], [WALL_Y + 410, 40, C.violet, 'peri']];
  bands.forEach(([y, h, col], i) => {
    g.fillStyle = rgba(col, 0.13 + 0.17 * em[i]); g.fillRect(0, y, W, h);
    if (i === 0) for (let k = 0; k < 14; k++) { const x = 40 + k * 76; g.strokeStyle = rgba(col, 0.5); g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + 4); g.bezierCurveTo(x + 18, y + 50, x - 18, y + 90, x + 6, y + 130); g.stroke(); }
    if (i === 1) for (let k = 0; k < 26; k++) { const yy = y + 12 + k * 9.5; g.strokeStyle = rgba(col, 0.28 + 0.2 * em[1]); g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 40) g.lineTo(x, yy + Math.sin(x * 0.02 + k) * 4); g.stroke(); }
    g.strokeStyle = rgba(col, 0.9); g.lineWidth = 3; g.shadowColor = col; g.shadowBlur = 14 + 20 * em[i]; g.beginPath(); for (let x = 0; x <= W; x += 30) g.lineTo(x, y + Math.sin(x * 0.015 + i) * 6); g.stroke(); g.shadowBlur = 0;
  });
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
    morula(g, x, TUBE_Y + Math.sin(t * 1.2) * 14, n, t, ta, 74 * (1 + 0.08 * pop));
    const day = Math.max(1, Math.min(5, 1 + Math.floor(4 * lin(t, 69.5, 73.0))));
    badge(g, t, 69.3, 77.6, `ДЕНЬ ${day}`, 420);
    title(g, t, 74.8, 77.6, [[n === 1 ? '' : n === 2 ? '2' : n === 4 ? '2 · 4' : '2 · 4 · 8', C.gold]], 560, 88);
    term(g, t, 70.3, 73.6, 'РЕСНИЧКИ ТРУБЫ', 'несут клетку к матке', 540, 1300, C.rose, { anchor: [540, TUBE_Y + 245], size: 52 });
  }
  if (t > 77.6) {
    const wa = st(t, 77.8, 78.6);
    const em = [M.bump(t, 80.6, 0.9) + st(t, 82.6, 83.4), M.bump(t, 81.4, 0.8), M.bump(t, 82.1, 0.8)];
    wall(g, t, wa, em);
    title(g, t, 78.0, 82.8, [['СТЕНКА МАТКИ', C.white], ['ТРИ СЛОЯ', C.rose]], 420, 76);
    term(g, t, 80.2, 82.9, 'ЭНДОМЕТРИЙ', null, 300, WALL_Y + 96, C.white, { size: 46, align: 'left' });
    term(g, t, 81.1, 82.9, 'МИОМЕТРИЙ', null, 300, WALL_Y + 300, C.white, { size: 46, align: 'left' });
    term(g, t, 81.7, 82.9, 'ПЕРИМЕТРИЙ', null, 300, WALL_Y + 500, C.white, { size: 46, align: 'left' });
    // blastocyst lands and roots (82.9..87.5)
    if (t > 82.6) {
      const k = E.inOutCubic(lin(t, 82.8, 84.2)), bx = 540, by = lerp(700, WALL_Y - 40, k), ba = st(t, 82.6, 83.2);
      const rk = E.outCubic(lin(t, 84.1, 86.4));
      if (rk > 0) for (let i = 0; i < 9; i++) {
        const an = Math.PI * (0.15 + 0.7 * i / 8), pts = [[bx + Math.cos(an) * 60, by + Math.sin(an) * 60]];
        for (let q = 1; q <= 5; q++) pts.push([pts[0][0] + Math.cos(an) * q * 26 * rk + Math.sin(q * 1.7 + i) * 10, pts[0][1] + Math.sin(an) * q * 30 * rk]);
        stroke(g, pts, C.gold, 4 - i % 2, ba, 16);
      }
      g.save(); g.globalAlpha = ba;
      g.strokeStyle = rgba(C.gold, 0.9); g.lineWidth = 4; g.shadowColor = C.gold; g.shadowBlur = 24; g.beginPath(); g.arc(bx, by, 72, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(255,200,140,0.15)'; g.fill(); g.shadowBlur = 0;
      for (let i = 0; i < 18; i++) { const an = i / 18 * TAU; dot(g, bx + Math.cos(an) * 64, by + Math.sin(an) * 64, 6, C.gold, 0.7, 1.8); }
      dot(g, bx - 22, by - 26, 26, '#FFE0A8', 0.9, 1.6);
      g.restore();
      badge(g, t, 83.0, 87.3, 'ДЕНЬ 7', 1330);
      title(g, t, 84.1, 87.3, [['ПУСТИЛ КОРНИ', C.gold]], 420, 80);
    }
  }
}

// CHAPTER 4 — building
const LAYERS = [[C.cyan, 'ЭКТОДЕРМА'], [C.red, 'МЕЗОДЕРМА'], [C.yel, 'ЭНТОДЕРМА']];
function icon(g, kind, x, y, s, col, a, t) {
  g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = col; g.shadowBlur = 18;
  g.beginPath();
  if (kind === 'brain') { g.ellipse(0, 0, 70, 52, 0, 0, TAU); g.moveTo(0, -52); g.bezierCurveTo(-14, -20, 14, 10, 0, 48); for (const sx of [-1, 1]) { g.moveTo(sx * 18, -34); g.quadraticCurveTo(sx * 46, -24, sx * 40, 0); g.moveTo(sx * 20, 14); g.quadraticCurveTo(sx * 50, 18, sx * 52, 34); } }
  else if (kind === 'skin') { for (let k = 0; k < 3; k++) { g.moveTo(-60, -24 + k * 24); for (let xx = -60; xx <= 60; xx += 10) g.lineTo(xx, -24 + k * 24 + Math.sin(xx * 0.15 + k) * 5); } }
  else if (kind === 'heart') { const b = 1 + 0.08 * beatK(t); g.scale(b, b); g.moveTo(0, 50); g.bezierCurveTo(-90, -10, -40, -70, 0, -30); g.bezierCurveTo(40, -70, 90, -10, 0, 50); }
  else if (kind === 'bone') { g.moveTo(-40, 0); g.lineTo(40, 0); for (const sx of [-1, 1]) { g.moveTo(sx * 40, 0); g.arc(sx * 52, -12, 14, Math.PI, TAU * 1.25, sx < 0); g.moveTo(sx * 40, 0); g.arc(sx * 52, 12, 14, 0, Math.PI, sx > 0); } }
  else if (kind === 'lungs') { const b = 1 + 0.07 * Math.sin(t * 2.2); g.scale(b, b); g.moveTo(0, -60); g.lineTo(0, -20); for (const sx of [-1, 1]) { g.moveTo(0, -20); g.quadraticCurveTo(sx * 14, -10, sx * 22, -14); g.moveTo(sx * 10, -40); g.bezierCurveTo(sx * 70, -60, sx * 80, 40, sx * 50, 56); g.bezierCurveTo(sx * 30, 60, sx * 12, 40, sx * 10, -40); } }
  g.stroke(); g.restore();
}
function embryoC(g, x, y, s, col, a, t) {   // curled embryo outline
  g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
  const pts = [[30, -80], [-20, -70], [-55, -30], [-60, 20], [-35, 60], [10, 75], [45, 55], [40, 25], [15, 30], [0, 10], [10, -20], [40, -30], [55, -55]];
  g.fillStyle = rgba(col, 0.22); g.beginPath(); pathCR(g, pts, true); g.fill();
  g.strokeStyle = col; g.lineWidth = 4; g.shadowColor = col; g.shadowBlur = 20; g.beginPath(); pathCR(g, pts, true); g.stroke();
  g.restore();
}
function sceneBuild(g, t) {
  background(g, t);
  // three germ layers 89..105
  const la = st(t, 88.6, 89.6) * (1 - st(t, 105.2, 106.0));
  if (la > 0) {
    const split = E.outBack(lin(t, 91.2, 92.2), 1.4);
    const toLeft = E.inOutCubic(lin(t, 96.4, 97.4));
    const cx = lerp(540, 250, toLeft), cy = lerp(980, 1010, toLeft), w = lerp(560, 260, toLeft);
    LAYERS.forEach(([col, name], i) => {
      const y = cy + (i - 1) * lerp(18, lerp(150, 230, toLeft), split);
      g.save(); g.globalAlpha = la;
      const gr = g.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.15, rgba(col, 0.75)); gr.addColorStop(0.85, rgba(col, 0.75)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.shadowColor = col; g.shadowBlur = 30; g.beginPath(); g.ellipse(cx, y, w / 2, 26, 0, 0, TAU); g.fill(); g.restore();
      const tt = [93.3, 94.7, 95.8][i];
      if (toLeft < 0.5) term(g, t, tt - 0.1, 96.6, name, null, cx, y - 44, col, { size: 52 });
      else { g.save(); g.globalAlpha = la * toLeft; txt(g, name, cx, y - 44, IF(30, 800), col, 'center', 4); g.restore(); }
    });
    badge(g, t, 89.4, 96.4, '3 НЕДЕЛЯ', 420);
    title(g, t, 91.3, 96.4, [['ТРЁХСЛОЙНЫЙ', C.gold]], 560, 84);
    // organs
    const rows = [[97.9, 0, ['brain', 'skin'], 'МОЗГ · КОЖА'], [100.2, 1, ['heart', 'bone'], 'СЕРДЦЕ · КОСТИ'], [102.5, 2, ['lungs'], 'ЛЁГКИЕ']];
    for (const [t0, i, kinds, name] of rows) {
      const k = E.outCubic(lin(t, t0, t0 + 0.8)); if (k <= 0) continue;
      const col = LAYERS[i][0], y0 = cy + (i - 1) * 230, x0 = cx + w / 2 + 10, x1 = 600;
      g.save(); g.globalAlpha = la; g.setLineDash([2, 12]); stroke(g, [[x0, y0], [lerp(x0, x1, k), y0]], col, 4, 0.9, 10); g.setLineDash([]); g.restore();
      kinds.forEach((kd, j) => icon(g, kd, 700 + j * 170 + (kinds.length === 1 ? 70 : 0), y0 - 10, 0.85, col, la * k, t));
      g.save(); g.globalAlpha = la * k; txt(g, name, 790, y0 + 92, IF(30, 800), col, 'center', 4); g.restore();
    }
    if (t > 103.8) title(g, t, 103.9, 105.5, [['ПРЯМО СЕЙЧАС', C.yel]], 1335, 60);
  }
  // three membranes 105.9..112.6
  if (t > 105.4) {
    const a = st(t, 105.6, 106.6) * (1 - st(t, 112.2, 112.8)), cx = 540, cy = 900;
    const rings = [[340, C.rose, 'ДЕЦИДУАЛЬНАЯ', 108.4], [270, C.violet, 'ХОРИОН', 109.5], [190, C.cyan, 'АМНИОН', 110.3]];
    rings.forEach(([r, col, name, t0], i) => {
      const k = E.outCubic(lin(t, 106.2 + i * 0.25, 107.2 + i * 0.25)), em = M.bump(t, t0 + 0.3, 0.8);
      g.save(); g.globalAlpha = a * k;
      g.fillStyle = rgba(col, 0.07 + 0.08 * em); g.beginPath(); g.arc(cx, cy, r * k, 0, TAU); g.fill();
      g.strokeStyle = col; g.lineWidth = 4 + 4 * em; g.shadowColor = col; g.shadowBlur = 20 + 30 * em; g.beginPath(); g.arc(cx, cy, r * k, 0, TAU); g.stroke();
      if (i === 1) for (let q = 0; q < 40; q++) { const an = q / 40 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(an) * r * k, cy + Math.sin(an) * r * k); g.lineTo(cx + Math.cos(an) * (r + 18) * k, cy + Math.sin(an) * (r + 18) * k); g.stroke(); }
      g.restore();
      term(g, t, t0 - 0.1, i === 2 ? 112.3 : rings[i + 1][3] - 0.1, name, null, 540, 1335, col, { size: 54 });
    });
    embryoC(g, cx, cy, 1.25, C.gold, a, t);
    title(g, t, 106.8, 112.3, [['ТРИ ОБОЛОЧКИ', C.white]], 420, 76);
  }
}

// CHAPTER 5 — the heart
function sceneHeart(g, t) {
  background(g, t, 0.6 * (1 - st(t, 112.6, 113.4)) + 0.6 * st(t, 116.2, 117.5));
  const beat = t >= 116.2 ? Math.exp(-(((t - 116.2) % 0.6)) * 7) : 0;
  const first = M.bump(t, 116.25, 0.3);
  if (t < 120.4) {
    const a = st(t, 112.8, 113.8) * (1 - st(t, 120.0, 120.5));
    embryoC(g, 540, 980, 2.2, C.violet, a * 0.6, t);
    const hb = dot; hb(g, 560, 1010, 18 + 18 * beat + 30 * first, C.red, a * (0.25 + 0.75 * st(t, 116.15, 116.3)), 3);
    if (first > 0) { g.fillStyle = rgba(C.white, first * 0.2); g.fillRect(0, 0, W, H); }
    for (let k = 0; k < 4; k++) {
      const tb = t - 116.2 - k * 0.6; if (tb < 0 || tb > 1.4) continue;
      g.strokeStyle = rgba(C.red, (1 - tb / 1.4) * 0.6); g.lineWidth = 4; g.beginPath(); g.arc(560, 1010, 40 + tb * 420, 0, TAU); g.stroke();
    }
    badge(g, t, 113.4, 120.2, 'ДЕНЬ 22', 420);
    title(g, t, 116.4, 120.2, [['ПЕРВЫЙ УДАР', C.red]], 560, 84);
    // heart line across the bottom
    if (t > 116.2) {
      const pts = []; for (let x = 0; x <= W; x += 8) { const tt = t - (W - x) / 600; const ph = tt >= 116.2 ? ((tt - 116.2) % 0.6) : 9; const v = ph < 0.08 ? -Math.sin(ph / 0.08 * Math.PI) * 90 : ph < 0.16 ? Math.sin((ph - 0.08) / 0.08 * Math.PI) * 40 : 0; pts.push([x, 1330 + v]); }
      g.save(); g.globalAlpha = a; g.strokeStyle = C.red; g.lineWidth = 4; g.shadowColor = C.red; g.shadowBlur = 16; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
    }
  }
  // montage: hand, face, I II III
  if (t > 120.3 && t < 122.4) {
    const a = win(t, 120.3, 122.4, 0.2), k = E.outCubic(lin(t, 120.5, 121.6));
    g.save(); g.globalAlpha = a; g.translate(540, 1000); g.strokeStyle = C.gold; g.lineWidth = 6; g.lineCap = 'round'; g.shadowColor = C.gold; g.shadowBlur = 24;
    g.beginPath(); g.ellipse(0, 60, 110, 130, 0, 0, TAU); g.stroke();
    for (let f = 0; f < 5; f++) { const an = -Math.PI / 2 + (f - 2) * 0.32 + (f === 0 ? -0.5 : 0), L = (f === 0 ? 120 : 170) * k; const bx = Math.cos(an) * 100, by = 60 + Math.sin(an) * 120; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(an) * L, by + Math.sin(an) * L); g.stroke(); }
    g.restore(); title(g, t, 120.6, 122.4, [['РУКИ', C.gold]], 560, 84);
  }
  if (t > 122.3 && t < 123.7) {
    const a = win(t, 122.3, 123.7, 0.2);
    const pts = [[620, 700], [520, 690], [430, 760], [400, 880], [410, 960], [380, 1010], [400, 1040], [395, 1080], [420, 1110], [430, 1170], [500, 1210], [600, 1200]];
    stroke(g, pts, C.gold, 6, a, 26);
    g.save(); g.globalAlpha = a; g.fillStyle = C.gold; g.beginPath(); g.ellipse(470, 920, 12, 6, 0, 0, TAU); g.fill(); g.restore();
    title(g, t, 122.5, 123.7, [['ЛИЦО', C.gold]], 560, 84);
  }
  if (t > 123.5) {
    const a = win(t, 123.5, 125.8, 0.25);
    ['I', 'II', 'III'].forEach((s, i) => { const k = E.outBack(lin(t, 123.6 + i * 0.28, 124.0 + i * 0.28)); if (k <= 0) return; g.save(); g.globalAlpha = a; g.translate(270 + i * 270, 1000); g.scale(k, k); glowTxt(g, s, 0, 60, LF(200, 700), C.gold, 40); g.restore(); });
    title(g, t, 123.7, 125.8, [['ТРИ ТРИМЕСТРА', C.white]], 560, 76);
  }
}

// FINALE
function fetus(g, x, y, s, col, a) {
  g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
  const body = [[40, -150], [-40, -140], [-95, -80], [-105, 0], [-80, 80], [-20, 130], [60, 120], [100, 60], [90, -10], [60, -50]];
  g.fillStyle = rgba(col, 0.16); g.strokeStyle = col; g.lineWidth = 5; g.shadowColor = col; g.shadowBlur = 26;
  g.beginPath(); pathCR(g, body, true); g.fill(); g.stroke();
  g.beginPath(); g.arc(30, -95, 72, 0, TAU); g.fill(); g.stroke();   // head
  g.beginPath(); g.moveTo(-10, 40); g.quadraticCurveTo(40, 10, 70, -20); g.stroke();   // arm
  g.beginPath(); g.moveTo(-60, 90); g.quadraticCurveTo(10, 60, 60, 90); g.stroke();   // leg
  g.restore();
}
function sceneFinal(g, t) {
  const light = st(t, 134.0, 138.6) * (1 - st(t, 146.4, 147.4));
  background(g, t);
  // recap: fetus + six triads around
  const fa = st(t, 125.9, 127.0) * (1 - st(t, 131.4, 132.2));
  if (fa > 0) {
    fetus(g, 540, 990, 1.0, C.gold, fa);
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
  // eye opens 131.8..135.4
  const ea = st(t, 131.8, 132.6) * (1 - st(t, 136.4, 137.6));
  if (ea > 0) {
    const open = E.inOutCubic(lin(t, 132.6, 133.6)), cx = 540, cy = 1000;
    g.save(); g.globalAlpha = ea;
    g.beginPath(); g.moveTo(cx - 300, cy); g.quadraticCurveTo(cx, cy - 230 * open - 8, cx + 300, cy); g.quadraticCurveTo(cx, cy + 170 * open + 8, cx - 300, cy); g.closePath();
    g.save(); g.clip();
    const ir = g.createRadialGradient(cx, cy, 10, cx, cy, 130); ir.addColorStop(0, '#1A0E20'); ir.addColorStop(0.35, '#3B2A20'); ir.addColorStop(0.75, '#8A5A3A'); ir.addColorStop(1, '#2A1A14');
    g.fillStyle = 'rgba(255,240,230,0.9)'; g.fillRect(cx - 320, cy - 260, 640, 520);
    g.fillStyle = ir; g.beginPath(); g.arc(cx, cy, 130, 0, TAU); g.fill();
    g.fillStyle = '#0A0508'; g.beginPath(); g.arc(cx, cy, 52, 0, TAU); g.fill();
    dot(g, cx - 40, cy - 46, 14, C.white, 0.95, 1.6);
    g.restore();
    g.strokeStyle = C.gold; g.lineWidth = 5; g.shadowColor = C.gold; g.shadowBlur = 24; g.stroke();
    g.restore();
    title(g, t, 132.2, 135.4, [['ЕЩЁ НЕ УМЕЯ ДЫШАТЬ —', C.white], ['УЖЕ ПОБЕДИТЕЛЬ', C.gold]], 420, 66);
  }
  // light floods in
  if (light > 0) {
    const r = lerp(0, 1500, E.inOutSine(light));
    const gr = g.createRadialGradient(540, 1000, 0, 540, 1000, Math.max(1, r)); gr.addColorStop(0, 'rgba(255,246,232,1)'); gr.addColorStop(0.7, 'rgba(255,226,190,0.95)'); gr.addColorStop(1, 'rgba(255,226,190,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const ink = '#3B1E5C';
    if (t > 138.8 && t < 147) {
      const a = win(t, 139.3, 143.2, 0.5);
      if (a > 0) {
        g.save(); g.globalAlpha = a;
        ['САМОЕ ТРУДНОЕ', 'ТЫ УЖЕ', 'ПРОШЁЛ'].forEach((s, i) => { const k = E.outCubic(lin(t, 139.3 + i * 0.25, 140.1 + i * 0.25)); g.globalAlpha = a * k; txt(g, s, W / 2, 900 + i * 120 + (1 - k) * 30, LF(104, 700), i === 2 ? '#C2185B' : ink); });
        g.restore();
      }
      const b = win(t, 143.3, 146.9, 0.5);
      if (b > 0) {
        g.save(); g.globalAlpha = b;
        txt(g, 'Всё остальное —', W / 2, 920, LF(76, 600, true), ink);
        txt(g, 'просто следующая', W / 2, 1020, LF(76, 600, true), ink);
        txt(g, 'глава', W / 2, 1120, LF(76, 600, true), '#C2185B');
        g.restore();
      }
    }
  }
  // end card 147..152, fade to black for the loop
  if (t > 146.8) {
    const k = (s) => E.outCubic(lin(t, s, s + 0.6));
    ['А У ТЕБЯ', 'ТАКОЕ', 'БЫЛО?'].forEach((s, i) => { const kk = k(147.2 + i * 0.15); if (kk <= 0) return; g.save(); g.globalAlpha = kk; glowTxt(g, s, W / 2, 860 + i * 125 + (1 - kk) * 40, LF(110, 700), i === 2 ? C.gold : C.white, 30); g.restore(); });
    const kn = k(148.4);
    if (kn > 0) { g.save(); g.globalAlpha = kn; g.fillStyle = C.gold; g.fillRect(W / 2 - 60, 1210, 120, 5); txt(g, '@aigerim.bioteacher', W / 2, 1300, IF(56, 800), C.white); txt(g, 'пиши в комментариях', W / 2, 1365, LF(40, 600, true), C.dim); g.restore(); }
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
    const bg = g.createLinearGradient(0, y - 120, 0, y + 70); bg.addColorStop(0, 'rgba(7,4,15,0)'); bg.addColorStop(0.5, light > 0.5 ? 'rgba(255,240,225,0.0)' : 'rgba(7,4,15,0.55)'); bg.addColorStop(1, 'rgba(7,4,15,0)');
    g.globalAlpha = a; g.fillStyle = bg; g.fillRect(0, y - 120, W, 190);
    c.words.forEach((w, j) => {
      const said = t >= w[0], now = t >= w[0] && t <= w[1] + 0.05;
      const col = light > 0.5 ? (said ? '#3B1E5C' : 'rgba(59,30,92,0.45)') : now ? C.gold : said ? C.white : 'rgba(255,247,238,0.42)';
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
    g.save(); g.fillStyle = `rgba(7,4,15,${0.65 * a})`; g.fillRect(0, 0, W, H);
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
  for (const [y0, y1] of [[0, 700], [1380, H]]) { const gr = g.createLinearGradient(0, y0, 0, y1); const top = y0 === 0; gr.addColorStop(top ? 0 : 1, 'rgba(7,4,15,0.9)'); gr.addColorStop(top ? 0.75 : 0.25, 'rgba(7,4,15,0.6)'); gr.addColorStop(top ? 1 : 0, 'rgba(7,4,15,0)'); g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); }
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
  async init() {
    await Promise.all([LF(80, 700), LF(60, 600, true), LF(60, 600), IF(40, 800), IF(40, 700)].map((f) => document.fonts.load(f, 'ЖжЁё—«»')));
    VOICE = await (await fetch('voice.json')).json();
    CHUNKS = buildChunks(VOICE.words);
    BG = buildBG();
    BLOOM = mk(W / 4, H / 4);
    GRAIN = mk(512, 512); const gc = GRAIN.getContext('2d'); const id = gc.createImageData(512, 512); const rnd = M.mulberry32(7);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (rnd() - 0.5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    gc.putImageData(id, 0, 0);
  },
  draw(g, u, t) {
    if (COVER) { drawCover(g); return; }
    if (t < 15.0) sceneHook(g, t);
    else if (t < 40.6) sceneRoad(g, t);
    else if (t < 65.5) sceneFortress(g, t);
    else if (t < 87.5) sceneHome(g, t);
    else if (t < 112.6) sceneBuild(g, t);
    else if (t < 125.7) sceneHeart(g, t);
    else sceneFinal(g, t);
    const light = t > 125.7 ? st(t, 134.0, 138.6) * (1 - st(t, 146.4, 147.4)) : 0;
    chapterCard(g, t);
    tracker(g, t, light);
    subtitles(g, t, light);
    // fade to black for the loop
    const fb = st(t, 151.6, 152.6); if (fb > 0) { g.fillStyle = `rgba(7,4,15,${fb})`; g.fillRect(0, 0, W, H); }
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
    g.fillStyle = 'rgba(12,7,26,0.55)'; M.rrect(g, W / 2 - ww / 2 - 44, 124, ww + 80, 58, 29); g.fill();
    g.strokeStyle = 'rgba(255,196,107,0.45)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = C.gold; g.beginPath(); g.arc(W / 2 - ww / 2 - 16, 153, 7, 0, TAU); g.fill();
    txt(g, wm, W / 2 - ww / 2 + 4, 166, IF(36, 700), C.white, 'left'); g.restore();
  },
});
