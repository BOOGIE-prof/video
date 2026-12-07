// Удар в солнечное сплетение — v2, «Тёмный кинематограф». Pure function of time: window.seek(t) paints frame t.
// Night stadium with backlit silhouettes, a slow-motion kick, the hit, a rewind into an x-ray of the torso, then
// hand-drawn high-resolution organs (lungs with bronchi, diaphragm with its central tendon, liver, stomach, aorta,
// celiac plexus), modelled on BioRender's anatomy templates. Plan: docs/shotlist.md. Timing in seconds (120 bpm).
import * as M from './lib/motion.js';
const { W, H, E, clamp, lerp, TAU, hash01 } = M;

const COVER = new URLSearchParams(location.search).has('cover');
const DF = (s) => `700 ${Math.round(s)}px Oswald`;
const UF = (s, w = 700) => `${w} ${Math.round(s)}px Inter`;
const C = { bg: '#05070B', cold: '#A7CCFF', amber: '#FFB547', white: '#F5F2EC', gray: '#AEB7C4', red: '#FF5A4E' };
const DEG = Math.PI / 180;
const st = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const lin = (t, a, b) => clamp((t - a) / (b - a));
const bump = (t, c, w) => { const x = (t - c) / w; return Math.abs(x) >= 1 ? 0 : Math.cos((x * Math.PI) / 2) ** 2; };
const R = (i, s = 1) => hash01(i, s);

// ------------------------------------------------------------------ sound hits (seconds -> beats)
const HITS_S = [
  [0.35, 'boot hits ball', 'thud'], [0.42, 'ball away', 'whoosh', { len: 0.5, from: 700, to: 2600 }], [0.5, 'caption', 'tick'],
  [1.8, 'cut: flight', 'whoosh', { len: 0.9, from: 2600, to: 500 }], [2.9, 'caption', 'tick'],
  [4.3, 'cut: defender', 'click'], [4.5, 'IMPACT', 'impact'], [4.85, 'caption', 'tick'], [5.95, 'why', 'sub', { len: 0.6 }],
  [6.8, 'rewind', 'whoosh', { len: 1.2, from: 4200, to: 300 }], [8.3, 'inside', 'sub', { len: 1.0 }],
  [8.6, 'label', 'click'], [8.95, 'label', 'click'], [9.3, 'label', 'click'], [9.65, 'label', 'click'], [10.0, 'label', 'click'],
  [11.0, 'inner impact', 'thud'], [11.5, 'caption', 'tick'],
  [13.5, 'dive', 'whoosh', { len: 0.8, from: 500, to: 1800 }], [14.6, 'plexus flash', 'blip', { pitch: 'D6' }], [14.75, 'spark', 'blip', { pitch: 'A6' }],
  [15.0, 'label', 'click'], [16.2, 'caption', 'tick'],
  [18.0, 'pull back', 'whoosh', { len: 0.6, from: 1800, to: 500 }], [18.3, 'caption', 'tick'],
  [18.8, 'command', 'blip', { pitch: 'A5' }], [19.7, 'denied', 'tok', { pitch: 'D3' }],
  [20.8, 'caption', 'tick'], [21.0, 'command', 'blip', { pitch: 'A5' }], [21.9, 'denied', 'tok', { pitch: 'D3' }],
  [23.0, 'time-lapse', 'click'], [23.3, 'caption', 'tick'], [25.8, 'caption', 'tick'], [26.0, 'breath back', 'bell', { pitch: 'F6' }],
  [27.5, 'outside', 'sub', { len: 0.8 }], [28.0, 'title', 'click'],
  [28.8, 'tip 1', 'pop', { pitch: 'D5' }], [30.0, 'tip 2', 'pop', { pitch: 'F5' }], [31.2, 'tip 3', 'pop', { pitch: 'A5' }], [32.2, 'note', 'tick'],
  [33.4, 'stands up', 'whoosh', { len: 0.5, from: 500, to: 1500 }],
  [34.5, 'end card', 'impact'], [35.6, 'nick', 'bell', { pitch: 'D6' }], [39.0, 'loop', 'click'],
];
// 6.8..9.8: the struggle to breathe, inserted after the hit; everything planned after 6.8 moves by INS.
const CUT = 6.8, INS = 3.0;
const TT = (t) => (t >= CUT + INS ? t - INS : t);
const STRUGGLE_S = [[4.95, 'caption', 'tick'], [6.75, 'caption', 'tick'], [7.55, 'attempt fails', 'thud', { pitch: 70, to: 40 }],
  [8.05, 'caption', 'tick'], [8.75, 'attempt fails', 'thud', { pitch: 70, to: 40 }], [9.0, 'why', 'sub', { len: 0.7 }]];
const HITS = [...HITS_S.filter(([s]) => s < 4.8 || s >= CUT).map(([s, ...r]) => [s >= CUT ? s + INS : s, ...r]), ...STRUGGLE_S]
  .sort((a, b) => a[0] - b[0]).map(([s, ...r]) => [s * 2, ...r]);

// ------------------------------------------------------------------ geometry helpers
// Smooth curve through points (Catmull-Rom -> cubic Bezier).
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
function polyAt(pts, q) {   // point at fraction q along a polyline (by length)
  let L = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let s = clamp(q) * L;
  for (let i = 0; i < seg.length; i++) {
    if (s <= seg[i] || i === seg.length - 1) { const k = seg[i] ? s / seg[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; }
    s -= seg[i];
  }
  return pts[pts.length - 1];
}
function txt(g, s, x, y, f, col, align = 'left', track = 0) {
  g.font = f; g.fillStyle = col; g.textAlign = align; g.letterSpacing = `${track}px`; g.fillText(s, x, y); g.letterSpacing = '0px'; g.textAlign = 'left';
}

// ------------------------------------------------------------------ offscreen canvases (figures, grain)
const mkCanvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const MK = mkCanvas(), BD = mkCanvas(), RM = mkCanvas();
const mk = MK.getContext('2d'), bd = BD.getContext('2d'), rm = RM.getContext('2d');
let GRAIN = null;

// ------------------------------------------------------------------ stadium at night
const TOWERS = [[0, 300], [470, 240], [950, 285]];   // world x inside a 1400 px cycle, lamp-head y
function stadium(g, t, { pan = 0, hz = 1130, dim = 1, bokeh = 0 } = {}) {
  let gr = g.createLinearGradient(0, 0, 0, hz);
  gr.addColorStop(0, '#010205'); gr.addColorStop(0.55, '#050C17'); gr.addColorStop(1, '#0E1D33');
  g.fillStyle = gr; g.fillRect(0, 0, W, hz);
  // stands silhouette
  g.fillStyle = '#03060B'; g.beginPath(); g.moveTo(0, hz);
  for (let x = 0; x <= W; x += 60) g.lineTo(x, hz - 250 + 18 * Math.sin((x + pan * 0.4) * 0.006) + 10 * Math.sin((x + pan * 0.4) * 0.019));
  g.lineTo(W, hz); g.closePath(); g.fill();
  // crowd: tiny lights in the stands
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 140; i++) {
    const x = ((R(i, 11) * 1600 - pan * 0.4) % 1600 + 1600) % 1600 - 260, y = hz - 230 + R(i, 12) * 210;
    const a = 0.12 + 0.35 * Math.max(0, Math.sin(t * (1 + R(i, 13) * 3) + R(i, 14) * TAU)) ** 6;
    g.fillStyle = `rgba(200,220,255,${a * dim})`; g.fillRect(x, y, 3, 3);
  }
  // floodlight towers, bloom and beams
  for (const [wx, ty] of TOWERS) {
    const sx = ((wx - pan * 0.25) % 1400 + 1400) % 1400 - 200;
    if (sx < -420 || sx > W + 420) continue;
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#0A0F18'; g.lineWidth = 10; g.beginPath(); g.moveTo(sx, ty + 70); g.lineTo(sx + 6, hz - 230); g.stroke();
    g.globalCompositeOperation = 'lighter';
    const bl = g.createRadialGradient(sx, ty + 30, 10, sx, ty + 30, 420);
    bl.addColorStop(0, `rgba(190,215,255,${0.55 * dim})`); bl.addColorStop(0.25, `rgba(120,165,235,${0.18 * dim})`); bl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = bl; g.fillRect(sx - 420, ty - 390, 840, 840);
    const bm = g.createLinearGradient(0, ty, 0, hz + 300);
    bm.addColorStop(0, `rgba(170,200,255,${0.10 * dim})`); bm.addColorStop(1, 'rgba(170,200,255,0)');
    g.fillStyle = bm; g.beginPath(); g.moveTo(sx - 40, ty + 30); g.lineTo(sx + 40, ty + 30); g.lineTo(sx + 330, hz + 320); g.lineTo(sx - 260, hz + 320); g.closePath(); g.fill();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { g.fillStyle = `rgba(235,244,255,${0.9 * dim})`; g.fillRect(sx - 75 + c * 31, ty + r * 22, 24, 15); }
  }
  g.globalCompositeOperation = 'source-over';
  // pitch
  gr = g.createLinearGradient(0, hz, 0, H);
  gr.addColorStop(0, '#0F2619'); gr.addColorStop(0.4, '#08140E'); gr.addColorStop(1, '#030605');
  g.fillStyle = gr; g.fillRect(0, hz, W, H - hz);
  for (let i = 0; i < 9; i++) {   // mowing stripes in perspective
    const y0 = hz + (H - hz) * ((i / 9) ** 1.6), y1 = hz + (H - hz) * (((i + 1) / 9) ** 1.6);
    if (i % 2) { g.fillStyle = `rgba(150,210,170,${0.035 * dim})`; g.fillRect(0, y0, W, y1 - y0); }
  }
  g.fillStyle = `rgba(220,235,255,${0.12 * dim})`; g.fillRect(0, hz + 46, W, 4);   // touch line
  // haze over the horizon + sheen where the light falls
  g.globalCompositeOperation = 'lighter';
  gr = g.createLinearGradient(0, hz - 420, 0, hz + 160);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, `rgba(90,130,200,${0.16 * dim})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, hz - 420, W, 580);
  // dust motes drifting through the beams
  for (let i = 0; i < 70; i++) {
    const x = ((R(i, 21) * 1500 - pan * 0.7 + t * (8 + R(i, 22) * 18)) % 1500 + 1500) % 1500 - 200;
    const y = ((R(i, 23) * H + t * (5 + R(i, 24) * 10)) % H);
    const a = (0.08 + 0.3 * R(i, 25)) * dim, r = 1.2 + R(i, 26) * 2.4;
    g.fillStyle = `rgba(200,220,255,${a})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  // out-of-focus stadium lights rushing past (flight shot)
  if (bokeh > 0) {
    for (let i = 0; i < 16; i++) {
      const x = ((R(i, 31) * 2200 - pan * 1.3) % 2200 + 2200) % 2200 - 400, y = 160 + R(i, 32) * 1200, r = 40 + R(i, 33) * 110;
      const warm = R(i, 34) > 0.75;
      const b = g.createRadialGradient(x, y, r * 0.2, x, y, r);
      const col = warm ? '255,190,110' : '160,200,255';
      b.addColorStop(0, `rgba(${col},${0.07 * bokeh})`); b.addColorStop(0.8, `rgba(${col},${0.11 * bokeh})`); b.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
  }
  g.restore();
}

// ------------------------------------------------------------------ backlit footballer silhouettes
const LEN = { tor: 300, neck: 36, head: 58, ua: 150, la: 140, th: 235, sh: 228, ft: 80 };
function joints(p, x, gy, f, s) {
  const dn = (a) => [f * Math.sin(a * DEG), Math.cos(a * DEG)];
  const up = (a) => [f * Math.sin(a * DEG), -Math.cos(a * DEG)];
  const fw = (a) => [f * Math.cos(a * DEG), Math.sin(a * DEG)];
  const add = (P, v, l) => [P[0] + v[0] * l * s, P[1] + v[1] * l * s];
  const hip = [0, 0];
  const leg = (a1, a2) => { const knee = add(hip, dn(a1), LEN.th), ankle = add(knee, dn(a2), LEN.sh); return { knee, ankle, toe: add(ankle, dn(a2 + 90), LEN.ft) }; };
  const legF = leg(p.lF1, p.lF2), legB = leg(p.lB1, p.lB2);
  const neck = add(hip, up(p.tor), LEN.tor), shoulder = add(hip, up(p.tor), LEN.tor - 28);
  const head = add(neck, up(p.tor + p.hd), LEN.neck + LEN.head);
  const arm = (a1, a2) => { const elbow = add(shoulder, dn(a1), LEN.ua); return { elbow, hand: add(elbow, dn(a2), LEN.la) }; };
  const armF = arm(p.aF1, p.aF2), armB = arm(p.aB1, p.aB2);
  const abd = add(add(hip, up(p.tor), 120), fw(p.tor), 58);
  const mouth = add(add(head, fw(p.tor + p.hd), 52), up(p.tor + p.hd), -14);
  let maxY = -1e9;
  for (const L of [legF, legB]) maxY = Math.max(maxY, L.knee[1] + 30 * s, L.ankle[1] + 18 * s, L.toe[1] + 14 * s);
  const dy = (p.air ? -p.air * s : 0) + gy - maxY;
  const J = { hip, neck, shoulder, head, legF, legB, armF, armB, abd, mouth };
  const mv = (P) => { P[0] += x; P[1] += dy; };
  for (const k of ['hip', 'neck', 'shoulder', 'head', 'abd', 'mouth']) mv(J[k]);
  for (const L of [legF, legB]) { mv(L.knee); mv(L.ankle); mv(L.toe); }
  for (const A of [armF, armB]) { mv(A.elbow); mv(A.hand); }
  return J;
}
function paintFig(g, J, s) {
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  const seg = (a, b, w) => { g.lineWidth = w * s; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
  const dot = (a, r) => { g.beginPath(); g.arc(a[0], a[1], r * s, 0, TAU); g.fill(); };
  for (const L of [J.legB, J.legF]) { seg(J.hip, L.knee, 96); seg(L.knee, L.ankle, 64); seg(L.ankle, L.toe, 34); dot(L.knee, 36); }
  const ax = J.neck[0] - J.hip[0], ay = J.neck[1] - J.hip[1], al = Math.hypot(ax, ay), px = -ay / al, py = ax / al;
  const at = (k, w) => [J.hip[0] + ax * k + px * w * s, J.hip[1] + ay * k + py * w * s];
  g.beginPath(); pathCR(g, [at(0, 70), at(0.35, 64), at(0.7, 84), at(0.93, 70), at(0.97, 0), at(0.93, -70), at(0.7, -84), at(0.35, -64), at(0, -70), at(-0.06, 0)]);
  g.lineWidth = 20 * s; g.fill(); g.stroke();
  seg(J.neck, J.head, 52); dot(J.head, 60);
  for (const A of [J.armB, J.armF]) { dot(J.shoulder, 44); seg(J.shoulder, A.elbow, 56); seg(A.elbow, A.hand, 44); dot(A.hand, 25); }
}
// Silhouette with a cold rim light on the edge that faces the light (L = direction towards the lamp).
function figure(g, pose, { x, gy, f, s = 1, L = [0.75, -0.65], rim = C.cold, rimW = 7, glow = 20 }) {
  const J = joints(pose, x, gy, f, s);
  const xs = [], ys = [];
  for (const P of [J.hip, J.head, J.legF.toe, J.legB.toe, J.legF.knee, J.legB.knee, J.armF.hand, J.armB.hand, J.armF.elbow, J.armB.elbow, J.neck]) { xs.push(P[0]); ys.push(P[1]); }
  const pad = 140 * s;
  const bx = Math.max(0, Math.floor(Math.min(...xs) - pad)), by = Math.max(0, Math.floor(Math.min(...ys) - pad));
  const bw = Math.min(W, Math.ceil(Math.max(...xs) + pad)) - bx, bh = Math.min(H, Math.ceil(Math.max(...ys) + pad)) - by;
  if (bw <= 0 || bh <= 0) return J;
  for (const c of [mk, bd, rm]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(bx, by, bw, bh); }
  paintFig(mk, J, s);
  bd.drawImage(MK, bx, by, bw, bh, bx, by, bw, bh); bd.globalCompositeOperation = 'source-in';
  const gr = bd.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#1B2433'); gr.addColorStop(1, '#080A0F');
  bd.fillStyle = gr; bd.fillRect(bx, by, bw, bh); bd.globalCompositeOperation = 'source-over';
  rm.drawImage(MK, bx, by, bw, bh, bx, by, bw, bh); rm.globalCompositeOperation = 'destination-out';
  rm.drawImage(MK, bx, by, bw, bh, bx - L[0] * rimW * s, by - L[1] * rimW * s, bw, bh);
  rm.globalCompositeOperation = 'source-in'; rm.fillStyle = rim; rm.fillRect(bx, by, bw, bh); rm.globalCompositeOperation = 'source-over';
  const hz = g.createRadialGradient(J.neck[0], J.neck[1] + 60 * s, 20 * s, J.neck[0], J.neck[1] + 60 * s, 620 * s);
  hz.addColorStop(0, 'rgba(110,150,215,0.30)'); hz.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = hz; g.fillRect(J.neck[0] - 620 * s, J.neck[1] - 560 * s, 1240 * s, 1240 * s); g.restore();
  g.drawImage(BD, bx, by, bw, bh, bx, by, bw, bh);
  g.save(); g.globalCompositeOperation = 'lighter';
  g.filter = `blur(${Math.round(glow * s)}px)`; g.globalAlpha = 0.8; g.drawImage(RM, bx, by, bw, bh, bx, by, bw, bh);
  g.filter = 'none'; g.globalAlpha = 1; g.drawImage(RM, bx, by, bw, bh, bx, by, bw, bh);
  g.restore();
  // faint warm kicker on the opposite edge (stadium spill)
  rm.clearRect(bx, by, bw, bh); rm.drawImage(MK, bx, by, bw, bh, bx, by, bw, bh); rm.globalCompositeOperation = 'destination-out';
  rm.drawImage(MK, bx, by, bw, bh, bx + L[0] * 4 * s, by - L[1] * 2 * s, bw, bh);
  rm.globalCompositeOperation = 'source-in'; rm.fillStyle = 'rgba(255,170,90,0.45)'; rm.fillRect(bx, by, bw, bh); rm.globalCompositeOperation = 'source-over';
  g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(RM, bx, by, bw, bh, bx, by, bw, bh); g.restore();
  return J;
}
const lerpPose = (a, b, k) => { const o = {}; for (const key in a) o[key] = lerp(a[key], b[key] ?? a[key], k); return o; };
const P = {
  // kicker, facing right
  BACK: { tor: -4, hd: -4, aF1: -40, aF2: -20, aB1: 48, aB2: 72, lF1: -42, lF2: -112, lB1: 10, lB2: 4 },
  CONTACT: { tor: -12, hd: 14, aF1: -58, aF2: -38, aB1: 62, aB2: 84, lF1: 16, lF2: 6, lB1: 13, lB2: 2 },
  FOLLOW: { tor: -18, hd: 6, aF1: -62, aF2: -48, aB1: 56, aB2: 70, lF1: 66, lF2: 58, lB1: 8, lB2: 0 },
  // defender, facing left (towards the ball)
  STAND: { tor: 7, hd: 0, aF1: 14, aF2: 34, aB1: -18, aB2: -6, lF1: 12, lF2: -3, lB1: -10, lB2: -14 },
  HIT: { tor: 34, hd: 18, aF1: 48, aF2: 108, aB1: 32, aB2: 92, lF1: 6, lF2: -12, lB1: -22, lB2: -20 },
  FOLD: { tor: 62, hd: 26, aF1: 64, aF2: 150, aB1: 56, aB2: 142, lF1: 42, lF2: -24, lB1: 14, lB2: -42 },
  KNEEL: { tor: 56, hd: 30, aF1: 58, aF2: 150, aB1: 50, aB2: 140, lF1: 78, lF2: -2, lB1: 8, lB2: -86 },
  ATTEMPT: { tor: 30, hd: -30, aF1: 36, aF2: 118, aB1: 30, aB2: 110, lF1: 78, lF2: -2, lB1: 8, lB2: -86 },
  KNEELUP: { tor: 10, hd: 4, aF1: 22, aF2: 60, aB1: 16, aB2: 52, lF1: 78, lF2: -2, lB1: 8, lB2: -86 },
};

// ------------------------------------------------------------------ football
const ICO = (() => {
  const p = (1 + Math.sqrt(5)) / 2;
  return [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]]
    .map((a) => { const n = Math.hypot(...a); return a.map((c) => c / n); });
})();
function rot3([x, y, z], ay, ax) {
  let c = Math.cos(ay), s = Math.sin(ay); [x, z] = [c * x + s * z, -s * x + c * z];
  c = Math.cos(ax); s = Math.sin(ax); [y, z] = [c * y - s * z, s * y + c * z];
  return [x, y, z];
}
function ball(g, x, y, r, spin, { squash = 0, alpha = 1, rim = C.cold } = {}) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(1 - squash, 1 + squash * 0.6);
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.save(); g.clip();
  let gr = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, 0, 0, r * 1.05);
  gr.addColorStop(0, '#E4E8EE'); gr.addColorStop(0.5, '#8E97A4'); gr.addColorStop(1, '#1C2129');
  g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r);
  g.fillStyle = '#12151B';
  for (const v of ICO) {
    const a0 = Math.abs(v[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let ax = [v[1] * a0[2] - v[2] * a0[1], v[2] * a0[0] - v[0] * a0[2], v[0] * a0[1] - v[1] * a0[0]];
    const n = Math.hypot(...ax); ax = ax.map((c) => c / n);
    const bx = [v[1] * ax[2] - v[2] * ax[1], v[2] * ax[0] - v[0] * ax[2], v[0] * ax[1] - v[1] * ax[0]];
    const c = rot3(v, spin, 0.45); if (c[2] < -0.15) continue;
    g.beginPath();
    for (let k = 0; k < 5; k++) {
      const th = (k / 5) * TAU, cs = Math.cos(0.34), sn = Math.sin(0.34);
      const q = [0, 1, 2].map((i) => v[i] * cs + (ax[i] * Math.cos(th) + bx[i] * Math.sin(th)) * sn);
      const pq = rot3(q, spin, 0.45);
      k ? g.lineTo(pq[0] * r, pq[1] * r) : g.moveTo(pq[0] * r, pq[1] * r);
    }
    g.closePath(); g.fill();
  }
  // shading towards the camera-left, cold rim on the right/top (the lamps are behind)
  gr = g.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.2, -r * 0.1, -r * 0.1, r * 1.15);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.75)');
  g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r);
  g.restore();
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = rim; g.lineCap = 'round';
  g.shadowColor = rim; g.shadowBlur = r * 0.25; g.lineWidth = Math.max(2, r * 0.07);
  g.beginPath(); g.arc(0, 0, r * 0.97, -2.1, 0.5); g.stroke();
  g.restore();
}

// ------------------------------------------------------------------ anatomy (body space: x right on screen, y down;
// sternal notch at 0,0; viewer's left is the body's right). Modelled on BioRender's respiratory / digestive templates.
const DOME = [[-470, 860], [-430, 720], [-360, 632], [-262, 586], [-180, 576], [-90, 594], [0, 612], [90, 598], [190, 586], [282, 602], [370, 652], [430, 732], [470, 860]];
function domeY(x) {
  const n = DOME.length;
  if (x <= DOME[0][0]) return DOME[0][1];
  if (x >= DOME[n - 1][0]) return DOME[n - 1][1];
  let i = 0; while (DOME[i + 1][0] < x) i++;
  const p0 = DOME[Math.max(0, i - 1)], p1 = DOME[i], p2 = DOME[i + 1], p3 = DOME[Math.min(n - 1, i + 2)];
  const s = (x - p1[0]) / (p2[0] - p1[0]);
  const m1 = (p2[1] - p0[1]) / 2, m2 = (p3[1] - p1[1]) / 2;
  const s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p1[1] + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * p2[1] + (s3 - s2) * m2;
}
const IP = [10, 780];   // point of impact: epigastrium, just below the xiphoid
const S = { D: 0, sq: 0, shock: -1, flash: 0 };
const wD = (x) => clamp(1 - (Math.abs(x) / 470) ** 2, 0.12, 1);
function def(x, y) {
  const k = clamp((y - 140) / 430);
  let nx = x * (1 - 0.05 * S.sq * k), ny = y + S.D * wD(x) * k;
  if (S.shock > 0 && S.shock < 1) {
    const dx = x - IP[0], dy = y - IP[1], d = Math.hypot(dx, dy) + 1e-3, Rr = S.shock * 950;
    const a = 22 * Math.exp(-(((d - Rr) / 80) ** 2)) * (1 - S.shock);
    nx += (dx / d) * a; ny += (dy / d) * a;
  }
  return [nx, ny];
}
const dp = (pts) => pts.map(([x, y]) => def(x, y));
const domeTop = (x) => domeY(x), domeBot = (x) => domeY(x) + (Math.abs(x) < 140 ? 26 : 34);

// lungs: fixed apex and lateral wall, base sitting on the dome
function lungPts(side) {
  const sg = side;   // -1 = body right (viewer left), +1 = body left
  const top = sg < 0
    ? [[-70, 520], [-60, 330], [-72, 240], [-90, 90], [-120, 0], [-165, -40], [-225, -22], [-300, 60], [-370, 200], [-405, 380], [-420, 520], [-425, 640]]
    : [[95, 300], [80, 150], [110, 10], [160, -38], [222, -20], [300, 60], [372, 210], [408, 390], [420, 560], [430, 668]];
  const base = [];
  if (sg < 0) { for (let x = -420; x <= -80; x += 34) base.push([x, domeTop(x) - 6]); }
  else { for (let x = 422; x >= 200; x -= 32) base.push([x, domeTop(x) - 6]); base.push([170, 590], [140, 520], [160, 440], [140, 370]); }
  return sg < 0 ? [...top, ...base] : [...top, ...base];
}
const LUNG_R = lungPts(-1), LUNG_L = lungPts(1);
const HEART = [[-70, 380], [10, 330], [110, 340], [200, 400], [245, 480], [230, 560], [180, 596], [60, 604], [-60, 590], [-110, 520], [-115, 440]];
const LIVER = (() => {
  const top = []; for (let x = -440; x <= 170; x += 30) top.push([x, domeBot(x) + 2]);
  return [...top, [196, 640], [180, 680], [120, 730], [40, 790], [-60, 850], [-200, 905], [-330, 902], [-420, 850], [-452, 770]];
})();
const STOMACH = [[128, 636], [176, 626], [250, 622], [322, 646], [372, 704], [388, 792], [362, 884], [300, 952], [200, 996], [90, 1004], [0, 980], [-64, 944], [-92, 908], [-70, 878], [-10, 896], [70, 902], [150, 872], [196, 806], [196, 724], [164, 670]];
const STOMACH_MID = [[250, 660], [330, 760], [312, 880], [200, 950], [60, 948], [-60, 912]];
const AORTA = [[70, 330], [70, 250], [100, 200], [150, 205], [140, 280], [80, 420], [64, 600], [56, 800], [54, 1000], [52, 1250]];
const CELIAC = { root: [54, 832], lg: [[54, 832], [110, 790], [170, 742]], sp: [[54, 832], [160, 852], [280, 832], [380, 862]], ch: [[54, 832], [-60, 842], [-160, 832], [-250, 852]], sma: [[54, 884], [34, 1000], [16, 1110]] };
const PHRENIC = [[[-70, -170], [-92, 40], [-132, 250], [-150, 430], [-168, 585]], [[70, -170], [92, 40], [150, 260], [222, 430], [204, 586]]];
const TORSO = (() => {   // frontal body outline, right half then mirrored (full figure for the x-ray rewind)
  const half = [[80, -170], [86, -40], [210, -6], [380, 30], [452, 92], [482, 210], [470, 520], [452, 820], [444, 1060], [452, 1210], [430, 1340], [378, 1336], [368, 1210], [376, 1250], [360, 1700], [300, 2200], [262, 2640], [306, 2700], [120, 2700], [112, 2200], [92, 1700], [0, 1460]];
  const left = half.slice(0, -1).map(([x, y]) => [-x, y]).reverse();
  return [...half, ...left.slice(0, -0 || undefined)];
})();
// bronchial trees, generated once (seeded)
const BRONCHI = (() => {
  const segs = [];
  const grow = (x, y, a, len, d, seed) => {
    if (d === 0 || len < 12) return;
    const x2 = x + Math.sin(a) * len, y2 = y + Math.cos(a) * len;
    segs.push([x, y, x2, y2, d]);
    const sp = 0.32 + 0.26 * R(seed, 3);
    grow(x2, y2, a - sp, len * (0.7 + 0.12 * R(seed, 5)), d - 1, seed * 2 + 1);
    grow(x2, y2, a + sp * 0.9, len * (0.68 + 0.12 * R(seed, 7)), d - 1, seed * 2 + 2);
  };
  grow(-112, 282, -0.55, 105, 7, 3); grow(-112, 282, -2.2, 80, 6, 5); grow(-112, 282, -1.35, 70, 6, 9);
  grow(120, 300, 0.5, 100, 7, 4); grow(120, 300, 2.25, 82, 6, 6); grow(120, 300, 1.3, 60, 5, 8);
  return segs;
})();
// celiac plexus: ganglia + a mesh of fibres around the celiac trunk + fibres running out along the arteries
const PLEX = (() => {
  const nodes = [];
  for (let i = 0; i < 30; i++) { const a = R(i, 41) * TAU, r = Math.sqrt(R(i, 42)); nodes.push([54 + Math.cos(a) * r * 150, 856 + Math.sin(a) * r * 92]); }
  const fibres = [];
  nodes.forEach((p, i) => {
    const near = nodes.map((q, j) => [Math.hypot(q[0] - p[0], q[1] - p[1]), j]).filter(([d, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 2);
    for (const [, j] of near) if (j > i) { const q = nodes[j]; const m = [(p[0] + q[0]) / 2 + (R(i * 7 + j, 43) - 0.5) * 30, (p[1] + q[1]) / 2 + (R(i * 7 + j, 44) - 0.5) * 30]; fibres.push([p, m, q]); }
  });
  for (const key of ['lg', 'sp', 'ch', 'sma']) for (const side of [-1, 1]) {
    const pts = key === 'sma' ? CELIAC.sma : CELIAC[key];
    fibres.push(pts.map(([x, y], k) => [x + side * 9 + (k ? (R(k + side * 5, 45) - 0.5) * 10 : 0), y + side * 7]));
  }
  for (const n of [[-8, 846], [118, 840]]) for (let k = 0; k < 7; k++) { const a = R(k + n[0], 46) * TAU; fibres.push([n, [n[0] + Math.cos(a) * 70, n[1] + Math.sin(a) * 50], [n[0] + Math.cos(a) * 140, n[1] + Math.sin(a) * 95]]); }
  const blob = (cx, cy, rx, ry, seed) => Array.from({ length: 11 }, (_, k) => { const a = (k / 11) * TAU, r = 0.75 + 0.35 * R(k, seed); return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; });
  return { nodes, fibres, ganglia: [blob(-8, 846, 46, 28, 47), blob(118, 840, 42, 26, 48), blob(-30, 912, 22, 15, 49), blob(130, 906, 20, 14, 50)] };
})();
const AIR = Array.from({ length: 110 }, (_, i) => {
  const sg = i % 2 ? 1 : -1;
  return { p: [sg * (130 + R(i, 51) * 220), 90 + R(i, 52) * 420], d: R(i, 53) * 0.55, sg };
});

// organ: lit, gradient-filled closed shape with a cold rim light on top and an optional glow
function organ(g, pts, { c0, c1, c2, rim = 'rgba(255,225,215,0.7)', glow = null, glowB = 36, alpha = 1, tex = null }) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(x1 - x0, y1 - y0) * 0.72;
  g.save(); g.globalAlpha = alpha;
  g.beginPath(); pathCR(g, pts);
  if (glow) { g.shadowColor = glow; g.shadowBlur = glowB; }
  const gr = g.createRadialGradient(cx - r * 0.18, cy - r * 0.32, r * 0.05, cx, cy, r);
  gr.addColorStop(0, c0); gr.addColorStop(0.5, c1); gr.addColorStop(1, c2);
  g.fillStyle = gr; g.fill();
  g.shadowBlur = 0; g.shadowColor = 'transparent';
  g.save(); g.clip();
  if (tex) tex(g, { x0, y0, x1, y1 });
  const rg = g.createLinearGradient(0, y0, 0, y1); rg.addColorStop(0, rim); rg.addColorStop(0.55, 'rgba(255,255,255,0)');
  g.strokeStyle = rg; g.lineWidth = 14; g.stroke();
  g.restore(); g.restore();
}
function tube(g, pts, w, c0, c1, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pathCR(g, pts, false); g.strokeStyle = c1; g.lineWidth = w; g.stroke();
  g.beginPath(); pathCR(g, pts.map(([x, y]) => [x - w * 0.18, y - w * 0.1]), false); g.strokeStyle = c0; g.lineWidth = w * 0.35; g.stroke();
  g.restore();
}

function diaphragm(g, alpha, spasm, flash) {
  const top = [], bot = [];
  for (let x = -470; x <= 470; x += 20) { top.push(def(x, domeTop(x))); }
  for (let x = 470; x >= -470; x -= 20) { bot.push(def(x, domeBot(x))); }
  g.save(); g.globalAlpha = alpha;
  const shape = () => { g.beginPath(); g.moveTo(top[0][0], top[0][1]); for (const p of top) g.lineTo(p[0], p[1]); for (const p of bot) g.lineTo(p[0], p[1]); g.closePath(); };
  // crura (the legs of the diaphragm) running down beside the aorta
  tube(g, [def(-30, 630), def(-24, 760), def(-6, 900), def(6, 1040)], 30, '#E0706A', '#8E2A2C', alpha);
  tube(g, [def(110, 628), def(98, 760), def(90, 900), def(84, 1020)], 24, '#E0706A', '#8E2A2C', alpha);
  shape();
  const gr = g.createLinearGradient(-470, 0, 470, 0);
  const red = spasm > 0 ? M.mix('#B83A39', '#FF3B30', 0.5 * spasm) : '#B83A39';
  gr.addColorStop(0, '#6E1A1E'); gr.addColorStop(0.24, red); gr.addColorStop(0.38, '#C98F88'); gr.addColorStop(0.44, '#E9E1DC');
  gr.addColorStop(0.56, '#E9E1DC'); gr.addColorStop(0.62, '#C98F88'); gr.addColorStop(0.76, red); gr.addColorStop(1, '#6E1A1E');
  g.shadowColor = spasm > 0 ? `rgba(255,70,60,${0.5 * spasm + 0.4 * flash})` : 'rgba(255,120,110,0.25)'; g.shadowBlur = 30 + 40 * flash;
  g.fillStyle = gr; g.fill(); g.shadowBlur = 0; g.shadowColor = 'transparent';
  g.save(); g.clip();
  // muscle fibres across the band, tendon fibres along it
  g.lineWidth = 2.2;
  for (let x = -466; x <= 466; x += 9) {
    if (Math.abs(x) < 150) continue;
    const a = def(x, domeTop(x) - 2), b = def(x + Math.sign(x) * 6, domeBot(x) + 2);
    g.strokeStyle = `rgba(60,8,12,${0.45 + 0.2 * R(x + 500, 61)})`; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.strokeStyle = 'rgba(255,170,160,0.18)'; g.beginPath(); g.moveTo(a[0] + 3, a[1]); g.lineTo(b[0] + 3, b[1]); g.stroke();
  }
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(150,130,125,0.55)';
  for (let k = 0; k < 4; k++) { g.beginPath(); for (let x = -150; x <= 150; x += 15) { const p = def(x, domeTop(x) + 6 + k * 5); x === -150 ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1]); } g.stroke(); }
  const rg = g.createLinearGradient(0, 560, 0, 650); rg.addColorStop(0, 'rgba(255,235,225,0.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.strokeStyle = rg; g.lineWidth = 8; g.beginPath(); for (const p of top) g.lineTo(p[0], p[1]); g.stroke();
  g.restore();
  if (flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * flash * 0.6; shape(); g.fillStyle = '#FF5A4E'; g.fill(); }
  g.restore();
}

function plexus(g, t, I, alpha) {
  if (alpha <= 0) return;
  g.save(); g.globalAlpha = alpha; g.lineCap = 'round';
  // celiac trunk and branches
  tube(g, dp(CELIAC.ch), 15, '#FF8C84', '#B3262C'); tube(g, dp(CELIAC.sp), 15, '#FF8C84', '#B3262C');
  tube(g, dp(CELIAC.lg), 11, '#FF8C84', '#B3262C'); tube(g, dp(CELIAC.sma), 17, '#FF8C84', '#B3262C');
  const glow = 0.35 + 0.65 * I;
  g.shadowColor = `rgba(255,190,80,${0.9 * I})`; g.shadowBlur = 24 * I;
  g.strokeStyle = `rgba(255,214,120,${0.55 + 0.45 * I})`; g.lineWidth = 2.6 + 1.6 * I;
  for (const f of PLEX.fibres) { g.beginPath(); pathCR(g, dp(f), false); g.stroke(); }
  g.shadowBlur = 0;
  for (const gp of PLEX.ganglia) organ(g, dp(gp), { c0: '#FFF1C2', c1: '#F2BE4E', c2: '#8C5A12', rim: 'rgba(255,255,230,0.8)', glow: `rgba(255,190,80,${glow})`, glowB: 20 + 40 * I });
  for (const n of PLEX.nodes) { const p = def(...n); g.fillStyle = `rgba(255,225,150,${0.6 + 0.4 * I})`; g.beginPath(); g.arc(p[0], p[1], 4.5, 0, TAU); g.fill(); }
  // impulses
  if (I > 0.05) {
    g.globalCompositeOperation = 'lighter';
    PLEX.fibres.forEach((f, i) => {
      const q = ((t * (0.9 + R(i, 62)) + R(i, 63)) % 1);
      const p = polyAt(dp(f), q);
      const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 16);
      gr.addColorStop(0, `rgba(255,250,220,${I})`); gr.addColorStop(1, 'rgba(255,200,90,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], 16, 0, TAU); g.fill();
    });
  }
  g.restore();
}

function anatomy(g, t, { front = 1, xray = 1, plexI = 0, spasm = 0, dflash = 0 }) {
  // spine shadow + aorta (behind everything)
  g.save(); g.globalAlpha = 0.5 * xray;
  for (let y = -120; y < 1300; y += 64) { g.fillStyle = 'rgba(210,215,225,0.10)'; M.rrect(g, -44, y, 88, 52, 14); g.fill(); }
  g.restore();
  tube(g, dp(AORTA), 46, '#FF8A80', '#A8262B', xray);
  tube(g, dp([[26, 300], [40, 450], [90, 600], [128, 636]]), 22, '#E9A9A2', '#8E4C4C', 0.8 * xray);   // oesophagus
  plexus(g, t, plexI, xray);
  // lungs
  const lungTex = (side) => (c, b) => {
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 140; i++) { const x = lerp(b.x0, b.x1, R(i + side * 300, 71)), y = lerp(b.y0, b.y1, R(i + side * 300, 72)); c.fillStyle = `rgba(255,210,205,${0.05 + 0.08 * R(i, 73)})`; c.beginPath(); c.arc(x, y, 6 + 14 * R(i, 74), 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(70,15,25,0.55)'; c.lineWidth = 4;
    const fiss = side < 0 ? [[[-420, 330], [-300, 360], [-180, 380], [-90, 330]], [[-400, 600], [-300, 500], [-200, 420], [-120, 300]]] : [[[400, 620], [320, 520], [230, 420], [140, 260]]];
    for (const f of fiss) { c.beginPath(); pathCR(c, dp(f), false); c.stroke(); }
  };
  const lungStyle = { c0: '#F7B7B2', c1: '#D0727A', c2: '#5E1E2C', glow: 'rgba(255,120,130,0.35)', glowB: 40 };
  organ(g, dp(LUNG_R), { ...lungStyle, alpha: xray, tex: lungTex(-1) });
  organ(g, dp(LUNG_L), { ...lungStyle, alpha: xray, tex: lungTex(1) });
  // bronchial tree + trachea
  g.save(); g.globalAlpha = xray; g.lineCap = 'round';
  for (const [x1, y1, x2, y2, d] of BRONCHI) {
    const a = def(x1, y1), b = def(x2, y2);
    g.strokeStyle = `rgba(255,236,228,${0.35 + d * 0.07})`; g.lineWidth = 1.2 + d * 1.5;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  }
  g.restore();
  tube(g, dp([[0, -230], [0, 60], [0, 200]]), 46, '#FFFFFF', '#C9B7B2', xray);
  tube(g, dp([[0, 200], [-60, 240], [-112, 282]]), 32, '#FFFFFF', '#C9B7B2', xray);
  tube(g, dp([[0, 200], [70, 250], [120, 300]]), 30, '#FFFFFF', '#C9B7B2', xray);
  g.save(); g.globalAlpha = 0.5 * xray; g.strokeStyle = '#8D7671'; g.lineWidth = 4;
  for (let y = -210; y < 190; y += 22) { const a = def(-20, y), b = def(20, y + 4); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, a[1] + 8, b[0], b[1]); g.stroke(); }
  g.restore();
  // heart
  organ(g, dp(HEART), { c0: '#E86A66', c1: '#9C2730', c2: '#3B0B14', alpha: 0.92 * xray, tex: (c) => {
    c.strokeStyle = 'rgba(255,200,120,0.35)'; c.lineWidth = 5; c.beginPath(); pathCR(c, dp([[90, 350], [120, 440], [150, 520], [170, 590]]), false); c.stroke(); } });
  diaphragm(g, xray, spasm, dflash);
  // stomach with rugae
  organ(g, dp(STOMACH), { c0: '#FBC6C0', c1: '#D98488', c2: '#6A2836', alpha: front * xray, glow: 'rgba(255,150,150,0.25)', tex: (c) => {
    c.lineWidth = 3; c.strokeStyle = 'rgba(120,35,50,0.35)';
    for (let k = -3; k <= 3; k++) {
      const pts = STOMACH_MID.map(([x, y], i) => { const n = i < STOMACH_MID.length - 1 ? STOMACH_MID[i + 1] : STOMACH_MID[i - 1]; const dx = n[0] - x, dy = n[1] - y, l = Math.hypot(dx, dy); const sg = i < STOMACH_MID.length - 1 ? 1 : -1; return [x - (dy / l) * k * 18 * sg + Math.sin(i * 2 + k) * 6, y + (dx / l) * k * 18 * sg]; });
      c.beginPath(); pathCR(c, dp(pts), false); c.stroke();
    }
  } });
  // liver with gallbladder and vessels
  organ(g, dp([[-180, 880], [-140, 860], [-112, 900], [-130, 950], [-170, 948]]), { c0: '#B7D08A', c1: '#6E8B3F', c2: '#2E3D17', alpha: front * xray });
  organ(g, dp(LIVER), { c0: '#C46A6A', c1: '#8A2F37', c2: '#2C0B11', alpha: front * xray, glow: 'rgba(200,80,80,0.25)', tex: (c) => {
    c.strokeStyle = 'rgba(40,6,12,0.45)'; c.lineWidth = 5;
    c.beginPath(); pathCR(c, dp([[-10, 650], [-30, 760], [-60, 860]]), false); c.stroke();
    c.strokeStyle = 'rgba(255,190,170,0.18)'; c.lineWidth = 3;
    const vess = [[[-120, 860], [-200, 780], [-300, 700]], [[-200, 780], [-260, 800], [-360, 790]], [[-160, 820], [-120, 720], [-130, 660]], [[-120, 860], [-40, 790], [60, 730], [140, 690]]];
    for (const v of vess) { c.beginPath(); pathCR(c, dp(v), false); c.stroke(); }
  } });
  // rib cage, faint bone light over everything
  g.save(); g.globalAlpha = 0.16 * xray; g.strokeStyle = '#EDEFF5'; g.lineCap = 'round';
  for (let i = 0; i < 10; i++) for (const sg of [-1, 1]) {
    const y = 40 + i * 62, w = 18 - i * 0.6;
    g.lineWidth = w;
    g.beginPath(); pathCR(g, dp([[sg * 50, y + 10], [sg * (200 + i * 6), y - 8 + i * 4], [sg * (360 + i * 6), y + 40 + i * 9], [sg * (440 - i * 4), y + 120 + i * 14]]), false); g.stroke();
  }
  g.lineWidth = 46; g.beginPath(); pathCR(g, dp([[0, 20], [0, 300], [0, 540]]), false); g.stroke();
  g.lineWidth = 14; for (const sg of [-1, 1]) { g.beginPath(); pathCR(g, dp([[0, 560], [sg * 120, 650], [sg * 260, 780], [sg * 350, 900]]), false); g.stroke(); }
  g.restore();
}

// ------------------------------------------------------------------ inside: camera, labels, effects
const CAMK = [[6.8, 0, 980, 0.40], [8.3, 0, 560, 0.95], [10.8, 0, 540, 1.0], [13.5, 0, 540, 1.0], [14.7, 40, 846, 2.3], [17.7, 40, 846, 2.45], [18.8, 0, 420, 0.9], [23.0, 0, 430, 0.92], [24.0, 0, 520, 0.95], [27.5, 0, 520, 1.0]];
function cam(t) {
  if (t <= CAMK[0][0]) return { x: CAMK[0][1], y: CAMK[0][2], s: CAMK[0][3] };
  for (let i = 0; i < CAMK.length - 1; i++) {
    const a = CAMK[i], b = CAMK[i + 1];
    if (t <= b[0]) {
      const k = i === 0 ? E.inOutCubic(lin(t, a[0], b[0])) : E.inOutCubic(lin(t, a[0], b[0]));
      const s = a[3] * (b[3] / a[3]) ** k;
      // keep the zoom anchored: interpolate the focus by how far the scale has travelled (log space)
      const kz = Math.abs(Math.log(b[3] / a[3])) > 0.01 ? Math.log(s / a[3]) / Math.log(b[3] / a[3]) : k;
      return { x: lerp(a[1], b[1], kz), y: lerp(a[2], b[2], kz), s };
    }
  }
  const l = CAMK[CAMK.length - 1]; return { x: l[1], y: l[2], s: l[3] };
}
const CY = 900;
const proj = (c, [x, y]) => [W / 2 + (x - c.x) * c.s, CY + (y - c.y) * c.s];

function label(g, kin, alpha, title, sub, A, T, align = 'left', col = C.white) {
  if (kin <= 0 || alpha <= 0) return;
  g.save(); g.globalAlpha = alpha;
  const k1 = E.outCubic(clamp(kin * 1.8)), k2 = E.outCubic(clamp(kin * 1.8 - 0.8));
  const ex = T[0] + (align === 'left' ? -16 : 16), ey = T[1] - 20;
  const mx = lerp(A[0], ex, k1), my = lerp(A[1], ey, k1);
  g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 10;
  g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(mx, my); g.stroke();
  g.fillStyle = col; g.beginPath(); g.arc(A[0], A[1], 8, 0, TAU); g.fill();
  g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(A[0], A[1], 16 + 6 * (1 - k1), 0, TAU); g.stroke();
  if (k2 > 0) {
    g.shadowBlur = 16;
    const dx = (align === 'left' ? -1 : 1) * (1 - k2) * 40;
    g.globalAlpha = alpha * k2;
    g.font = DF(58); g.letterSpacing = '1.5px'; const tw = g.measureText(title).width; g.font = UF(32); const sw = sub ? g.measureText(sub).width : 0; g.letterSpacing = '0px';
    const pw = Math.max(tw, sw) + 36, px0 = align === 'left' ? T[0] + dx - 18 : T[0] + dx - pw + 18;
    g.shadowBlur = 0; g.fillStyle = 'rgba(4,6,10,0.62)'; M.rrect(g, px0, T[1] - 62, pw, sub ? 122 : 80, 14); g.fill(); g.shadowBlur = 16;
    txt(g, title, T[0] + dx, T[1], DF(58), col, align, 1.5);
    if (sub) txt(g, sub, T[0] + dx, T[1] + 44, UF(32), C.gray, align);
  }
  g.restore();
}

function caption(g, lines, t0, t1, t, { y = 1300, size = 112 } = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const out = st(t, t1, t1 + 0.2), inn = st(t, t0, t0 + 0.15);
  const lh = size * 1.04;
  g.save();
  const top = y - size * 1.5, bot = y + (lines.length - 1) * lh + size * 0.6;
  const gr = g.createLinearGradient(0, top - 80, 0, bot + 80);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.3, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.75, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = inn * (1 - out); g.fillStyle = gr; g.fillRect(0, top - 80, W, bot - top + 160);
  let wi = 0;
  lines.forEach(([str, col], li) => {
    let sz = size; g.font = DF(sz); g.letterSpacing = '2px';
    let tw = g.measureText(str).width; if (tw > 960) { sz *= 960 / tw; g.font = DF(sz); tw = g.measureText(str).width; }
    const sp = g.measureText(' ').width;
    let x = W / 2 - tw / 2; const by = y + li * lh - out * 36;
    for (const w of str.split(' ')) {
      const ww = g.measureText(w).width;
      const k = E.outCubic(clamp((t - t0 - wi * 0.07) / 0.3)); wi++;
      if (k > 0) {
        g.save(); g.beginPath(); g.rect(x - 12, by - sz * 1.0, ww + 24, sz * 1.22); g.clip();
        g.globalAlpha = 1 - out; g.fillStyle = col || C.white; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 18;
        g.fillText(w, x, by + (1 - k) * sz * 1.1); g.restore();
      }
      x += ww + sp;
    }
  });
  g.letterSpacing = '0px'; g.restore();
}

function badge(g, kind, label_, t, alpha = 1, extra = null) {
  if (alpha <= 0) return;
  g.save(); g.globalAlpha = alpha;
  g.font = DF(40); g.letterSpacing = '3px';
  const tw = g.measureText(label_).width + (extra ? g.measureText(extra).width + 30 : 0);
  const w = tw + 84, x0 = W / 2 - w / 2, y0 = 222, h = 60;
  g.fillStyle = 'rgba(5,7,11,0.6)'; M.rrect(g, x0, y0, w, h, 30); g.fill();
  g.strokeStyle = 'rgba(167,204,255,0.35)'; g.lineWidth = 1.5; g.stroke();
  const ix = x0 + 36, iy = y0 + h / 2;
  if (kind === 'rec') { g.fillStyle = `rgba(255,90,78,${0.55 + 0.45 * Math.abs(Math.sin(t * 3))})`; g.beginPath(); g.arc(ix, iy, 9, 0, TAU); g.fill(); }
  else {
    const dir = kind === 'rew' ? -1 : 1; g.fillStyle = kind === 'rew' ? C.white : C.amber;
    for (const o of [-9, 7]) { g.beginPath(); g.moveTo(ix + o - dir * 8, iy - 10); g.lineTo(ix + o + dir * 8, iy); g.lineTo(ix + o - dir * 8, iy + 10); g.closePath(); g.fill(); }
  }
  g.fillStyle = C.white; g.textAlign = 'left'; g.fillText(label_, ix + 30, iy + 14);
  if (extra) { g.fillStyle = C.amber; g.fillText(extra, ix + 30 + g.measureText(label_).width + 30, iy + 14); }
  g.letterSpacing = '0px'; g.restore();
}

function inside(g, t, { reveal = 1, scanY = null } = {}) {
  // diaphragm / lung state
  let D = 0;
  if (t >= 11.0) D = -72 * E.outCubic(lin(t, 11.0, 11.7));
  const spasm = st(t, 11.5, 12.2) * (1 - st(t, 23.0, 25.2));
  D += spasm * (5 * Math.sin(t * 47) + 3.5 * Math.sin(t * 31 + 1));
  const rec = E.inOutCubic(lin(t, 23.0, 25.8));
  D = lerp(D, 0, rec) + rec * 24 * Math.sin((t - 23.0) * 2.6);
  S.D = D; S.sq = clamp(-D / 72, -0.4, 1); S.shock = t >= 11.0 && t < 11.9 ? (t - 11.0) / 0.9 : -1;
  const c = cam(t);
  // background: deep blue-black with a soft spotlight on the torso
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  const sp = g.createRadialGradient(W / 2, CY - 120, 40, W / 2, CY, 1100);
  sp.addColorStop(0, 'rgba(40,60,95,0.55)'); sp.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sp; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, CY); g.scale(c.s, c.s); g.translate(-c.x, -c.y);
  // body silhouette with rim
  g.save(); g.beginPath(); pathCR(g, TORSO); g.arc(0, -330, 150, 0, TAU);
  const bg = g.createLinearGradient(0, -480, 0, 2700); bg.addColorStop(0, '#141A26'); bg.addColorStop(0.4, '#0B0F17'); bg.addColorStop(1, '#05070B');
  g.fillStyle = bg; g.fill('nonzero');
  g.strokeStyle = 'rgba(167,204,255,0.55)'; g.lineWidth = 5 / c.s; g.shadowColor = 'rgba(140,190,255,0.8)'; g.shadowBlur = 24; g.stroke();
  g.restore();
  // organs, revealed by the x-ray scan during the rewind
  const front = 1 - 0.72 * st(t, 13.7, 14.6) * (1 - st(t, 17.6, 18.5));
  const plexI = st(t, 14.5, 14.8) * (1 - 0.45 * st(t, 15.6, 17.4)) * (1 - st(t, 17.8, 18.6)) + 0.25 * bump(t, 11.15, 0.4);
  const pulses = [18.8, 21.0];
  let dflash = 0; for (const p of pulses) dflash = Math.max(dflash, bump(t, p + 0.95, 0.3));
  g.save();
  if (scanY !== null) { const yb = (scanY - CY) / c.s + c.y; g.beginPath(); g.rect(-2000, -2000, 4000, yb + 2000); g.clip(); }
  anatomy(g, t, { front, xray: reveal, plexI, spasm: spasm * (1 - rec), dflash });
  // phrenic nerves + commands from the brain
  const nv = st(t, 18.3, 18.7) * (1 - st(t, 22.6, 23.2));
  if (nv > 0) {
    g.save(); g.globalAlpha = nv; g.strokeStyle = 'rgba(255,214,120,0.85)'; g.lineWidth = 4; g.shadowColor = 'rgba(255,190,80,0.8)'; g.shadowBlur = 12;
    for (const n of PHRENIC) { g.beginPath(); pathCR(g, dp(n), false); g.stroke(); }
    g.globalCompositeOperation = 'lighter';
    for (const p0 of pulses) {
      const q = lin(t, p0, p0 + 0.95);
      if (q <= 0 || q >= 1) continue;
      for (const n of PHRENIC) {
        const p = polyAt(dp(n), E.inQuad(q));
        const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 40); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(1, 'rgba(255,190,80,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], 40, 0, TAU); g.fill();
      }
    }
    g.restore();
  }
  // air leaving (11.1) and coming back (24)
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const a of AIR) {
    for (const [t0, dir] of [[11.1, 1], [24.0, -1]]) {
      let q = lin(t, t0 + a.d * (dir > 0 ? 1 : 2.2), t0 + a.d * (dir > 0 ? 1 : 2.2) + (dir > 0 ? 0.9 : 1.4));
      if (q <= 0 || q >= 1) continue;
      if (dir < 0) q = 1 - q;
      const path = [def(...a.p), def(a.sg * 100, 280), def(0, 200), def(0, -60), def(0, -330)];
      const p = polyAt(path, E.inOutSine(q));
      const al = Math.sin(q * Math.PI) * 0.8;
      const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 14); gr.addColorStop(0, `rgba(220,240,255,${al})`); gr.addColorStop(1, 'rgba(160,200,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], 14, 0, TAU); g.fill();
    }
  }
  g.restore();
  g.restore();
  // the ball arriving from the camera side, and the shock ring
  if (t > 10.1 && t < 11.6) {
    const q = lin(t, 10.1, 11.0), r = lerp(520, 110, E.inQuad(q)), al = t < 11.0 ? 0.4 * st(t, 10.1, 10.5) : 0.4 * (1 - lin(t, 11.0, 11.5));
    ball(g, IP[0], IP[1], r, t * 1.5, { alpha: al, squash: t > 11 ? 0.35 * lin(t, 11, 11.25) : 0 });
  }
  if (S.shock > 0) {
    const r = S.shock * 950;
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,190,110,${0.8 * (1 - S.shock)})`; g.lineWidth = 14 * (1 - S.shock) + 2; g.shadowColor = C.amber; g.shadowBlur = 30;
    g.beginPath(); g.arc(IP[0], IP[1], r, 0, TAU); g.stroke(); g.restore();
  }
  if (dflash > 0.2) {   // command refused: a cross on the tendon
    const p = def(0, 590); g.save(); g.globalAlpha = clamp((dflash - 0.2) * 1.6); g.strokeStyle = C.white; g.lineWidth = 12; g.lineCap = 'round';
    g.shadowColor = 'rgba(255,60,50,1)'; g.shadowBlur = 24; const s = 40;
    g.beginPath(); g.moveTo(p[0] - s, p[1] - s - 60); g.lineTo(p[0] + s, p[1] + s - 60); g.moveTo(p[0] + s, p[1] - s - 60); g.lineTo(p[0] - s, p[1] + s - 60); g.stroke(); g.restore();
  }
  g.restore();
  if (scanY !== null) {   // scan bar
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createLinearGradient(0, scanY - 90, 0, scanY + 6); gr.addColorStop(0, 'rgba(120,180,255,0)'); gr.addColorStop(1, 'rgba(170,210,255,0.55)');
    g.fillStyle = gr; g.fillRect(0, scanY - 90, W, 96); g.fillStyle = 'rgba(230,245,255,0.9)'; g.fillRect(0, scanY, W, 3); g.restore();
  }
  return c;
}

function insideText(g, t, c) {
  const lk = (a, b) => [lin(t, a, a + 0.55), 1 - st(t, b - 0.25, b)];
  const A = (p) => proj(c, def(...p));
  if (t < 11.1) {
    label(g, ...lk(8.6, 11.0), 'ЛЁГКИЕ', 'и бронхи', A([-270, 230]), [70, 430]);
    label(g, ...lk(8.95, 11.0), 'ДИАФРАГМА', 'сухожильный центр', A([60, 606]), [1010, 520], 'right');
    label(g, ...lk(9.3, 11.0), 'ПЕЧЕНЬ', null, A([-280, 790]), [70, 1290]);
    label(g, ...lk(9.65, 11.0), 'ЖЕЛУДОК', null, A([300, 820]), [1010, 1220], 'right');
    label(g, ...lk(10.0, 11.0), 'АОРТА', null, A([56, 1120]), [1010, 1420], 'right');
  }
  caption(g, [['ВОЗДУХ'], ['ВЫБИТ', C.amber]], 11.5, 13.4, t);
  if (t > 14.6 && t < 18.2) {
    label(g, ...lk(15.0, 18.0), 'СОЛНЕЧНОЕ СПЛЕТЕНИЕ', 'узел нервов за желудком, перед аортой', A([-8, 846]), [70, 430], 'left', C.amber);
    label(g, ...lk(15.4, 18.0), 'АОРТА', null, A([52, 1020]), [1010, 1170], 'right');
  }
  caption(g, [['БОЛЬ, ТОШНОТА,'], ['СЛАБОСТЬ', C.amber]], 16.2, 17.9, t);
  if (t > 18.3 && t < 23.0) {
    const p = proj(c, def(0, -170));
    const k = lin(t, 18.6, 18.9) * (1 - st(t, 22.4, 22.9));
    if (k > 0) { g.save(); g.globalAlpha = k; g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 14;
      txt(g, 'МОЗГ: «ВДОХ!»', p[0], Math.max(p[1] - 30, 380), DF(64), C.amber, 'center', 2);
      txt(g, 'команда по диафрагмальным нервам', p[0], Math.max(p[1] - 30, 380) + 44, UF(32), C.gray, 'center'); g.restore(); }
  }
  caption(g, [['ДИАФРАГМА'], ['В СПАЗМЕ', C.red]], 18.3, 20.6, t);
  caption(g, [['ВДОХ'], ['НЕ ПОЛУЧАЕТСЯ', C.red]], 20.8, 22.9, t);
  caption(g, [['ЧЕРЕЗ'], ['1–2 МИНУТЫ', C.amber]], 23.3, 25.6, t);
  caption(g, [['ДЫХАНИЕ'], ['ВЕРНУЛОСЬ', C.amber]], 25.8, 27.45, t);
}

// ------------------------------------------------------------------ scenes outside
function sceneKick(g, ta) {   // ta: 0 = film start; -1..0 is the loop tail
  const kc = 0.35;
  const k = ta < kc ? 0.5 * E.inQuad(clamp((ta + 1) / (kc + 1))) : 0.5 + 0.5 * E.outCubic(clamp((ta - kc) / 1.6));
  const pose = k < 0.5 ? lerpPose(P.BACK, P.CONTACT, k / 0.5) : lerpPose(P.CONTACT, P.FOLLOW, (k - 0.5) / 0.5);
  const zoom = 1 + 0.06 * E.inOutSine(clamp((ta + 1) / 2.8));
  g.save(); M.zoomAbout(g, zoom, 560, 1300);
  stadium(g, ta + 40, { pan: ta * 40, hz: 1150 });
  const gy = 1560, x = 400;
  // contact point: where the boot meets the ball at kc
  const Jc = joints(P.CONTACT, x, gy, 1, 1), br = 42;
  const bx0 = Jc.legF.toe[0] + 30, by0 = gy - br;
  // ground shadow + light pool
  g.save(); const pl = g.createRadialGradient(x + 60, gy + 10, 10, x + 60, gy + 10, 420); pl.addColorStop(0, 'rgba(160,200,255,0.16)'); pl.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = pl; g.fillRect(x - 400, gy - 300, 900, 600); g.restore();
  figure(g, pose, { x, gy, f: 1, s: 1, L: [0.8, -0.6] });
  let bx = bx0, by = by0, sq = 0;
  if (ta >= kc) { const d = ta - kc; bx = bx0 + d * 330; by = by0 - d * 150; sq = 0.3 * Math.exp(-d * 9); }
  ball(g, bx, by, br, ta * 2, { squash: sq });
  if (ta >= kc && ta < kc + 0.8) {   // grass and dust kicked up
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const d = ta - kc, a = -0.3 - R(i, 81) * 2.2, v = 120 + R(i, 82) * 260;
      const px = bx0 - 10 + Math.cos(a) * v * d, py = gy - 6 + Math.sin(a) * v * d + 300 * d * d;
      g.fillStyle = `rgba(190,220,255,${0.5 * (1 - d / 0.8)})`; g.fillRect(px, py, 4, 4);
    }
    g.restore();
  }
  g.restore();
  return [bx, by];
}
function sceneFlight(g, t) {
  const d = t - 1.8, pan = d * 300;
  stadium(g, t, { pan, hz: 1250, bokeh: 1 });
  const x = 470 + d * 60, y = 900 + d * 22, r = 175;
  // streaks of air behind the ball
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const oy = (R(i, 91) - 0.5) * r * 1.6, len = 160 + R(i, 92) * 360, ph = ((t * (1.5 + R(i, 93)) + R(i, 94)) % 1);
    const sx = x - r * 0.6 - ph * 600;
    const gr = g.createLinearGradient(sx - len, 0, sx, 0); gr.addColorStop(0, 'rgba(170,205,255,0)'); gr.addColorStop(1, `rgba(200,225,255,${0.22 * (1 - ph)})`);
    g.strokeStyle = gr; g.lineWidth = 2 + R(i, 95) * 3; g.beginPath(); g.moveTo(sx - len, y + oy); g.lineTo(sx, y + oy); g.stroke();
  }
  g.restore();
  ball(g, x, y, r, 0.9 + d * 0.9);
  // the defender appears in the distance as the ball arrives
  const a = st(t, 3.3, 4.2);
  if (a > 0) { g.save(); g.globalAlpha = a; figure(g, P.STAND, { x: 1180 - d * 90, gy: 1560, f: -1, s: 0.75, L: [-0.7, -0.7] }); g.restore(); }
}
function sceneHit(g, t) {
  const hit = 4.5, frz = 4.9;
  const sh = t > hit && t < hit + 0.6 ? (1 - (t - hit) / 0.6) ** 2 : 0;
  const zoom = 1 + 0.12 * E.outCubic(lin(t, 4.3, 6.8));
  g.save();
  g.translate(M.noise1(t * 40, 5) * 26 * sh, M.noise1(t * 40, 9) * 26 * sh);
  M.zoomAbout(g, zoom, 620, 980);
  // the struggle: the camera creeps in on the kneeling player, heartbeat pulses the frame
  const hb = Math.max(0, Math.sin(TAU * 1.8 * (t - 4.5))) ** 8;
  M.zoomAbout(g, 1 + 0.32 * E.inOutCubic(lin(t, 6.2, 9.7)) + 0.012 * hb * (t > 4.9 ? 1 : 0), 560, 1230);
  stadium(g, t, { pan: 200 + (t - 4.3) * 20, hz: 1130 });
  const dark = st(t, 5.4, 6.6);
  if (dark > 0) { g.fillStyle = `rgba(3,5,8,${0.5 * dark})`; g.fillRect(-200, -200, W + 400, H + 400); }
  let pose;
  if (t < hit) pose = P.STAND;
  else if (t < frz) pose = lerpPose(P.STAND, P.HIT, E.outCubic(lin(t, hit, hit + 0.12)));
  else if (t < 5.6) pose = lerpPose(P.HIT, P.FOLD, E.inOutCubic(lin(t, frz, 5.6)));
  else if (t < 6.4) pose = lerpPose(P.FOLD, P.KNEEL, E.inOutCubic(lin(t, 5.6, 6.4)));
  else {
    const att = (a0) => E.outCubic(lin(t, a0, a0 + 0.5)) * (1 - E.inCubic(lin(t, a0 + 0.65, a0 + 0.95)));
    pose = lerpPose(P.KNEEL, P.ATTEMPT, Math.max(att(6.9), att(8.1)));
    const jolt = bump(t, 7.6, 0.25) + bump(t, 8.8, 0.25);   // the failed gasp jerks the body
    pose.tor += jolt * 6 * Math.sin(t * 60) + 1.5 * Math.sin(t * 9);
  }
  const gy = 1580, x = 660 + 40 * E.outCubic(lin(t, hit, 5.2));
  const pl = g.createRadialGradient(x, gy, 10, x, gy, 420); pl.addColorStop(0, 'rgba(160,200,255,0.16)'); pl.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = pl; g.fillRect(x - 420, gy - 300, 840, 600);
  const J = figure(g, pose, { x, gy, f: -1, s: 1, L: [0.7, -0.7] });
  const Jh = joints(P.HIT, 660, gy, -1, 1);
  const cp = [Jh.abd[0] - 44, Jh.abd[1]];
  let bx, by, sq = 0;
  if (t < hit) { const q = lin(t, 4.3, hit); bx = lerp(-120, cp[0], q); by = lerp(cp[1] - 40, cp[1], q); }
  else if (t < frz) { bx = cp[0] + 8; by = cp[1]; sq = 0.28; }
  else { const d = t - frz; bx = cp[0] - d * 420; by = Math.min(gy - 42, cp[1] + d * 120 + 700 * d * d); sq = 0.28 * Math.exp(-d * 10); }
  ball(g, bx, by, 42, t * 3, { squash: sq });
  // shock + breath forced out (cold night air makes it visible)
  if (t >= hit && t < hit + 0.5) {
    const q = (t - hit) / 0.5;
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,190,110,${0.9 * (1 - q)})`; g.lineWidth = 10 * (1 - q) + 2; g.shadowColor = C.amber; g.shadowBlur = 30;
    g.beginPath(); g.arc(cp[0], cp[1], 30 + q * 260, 0, TAU); g.stroke();
    const fl = g.createRadialGradient(cp[0], cp[1], 0, cp[0], cp[1], 200); fl.addColorStop(0, `rgba(255,220,170,${0.7 * (1 - q)})`); fl.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = fl; g.beginPath(); g.arc(cp[0], cp[1], 200, 0, TAU); g.fill(); g.restore();
  }
  // pain at the solar plexus: a pulsing glow under the ribs, in time with the heartbeat
  if (t > frz - 0.1) {
    const k = st(t, frz - 0.1, frz + 0.3), pz = 0.45 + 0.55 * hb;
    g.save(); g.globalCompositeOperation = 'lighter';
    const gl = g.createRadialGradient(J.abd[0], J.abd[1], 0, J.abd[0], J.abd[1], 150);
    gl.addColorStop(0, `rgba(255,200,120,${0.75 * k * pz})`); gl.addColorStop(0.35, `rgba(255,110,70,${0.35 * k * pz})`); gl.addColorStop(1, 'rgba(255,60,40,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(J.abd[0], J.abd[1], 150, 0, TAU); g.fill(); g.restore();
  }
  // inhale attempts: cold air is drawn towards the mouth, stops short, and drifts away
  for (const a0 of [6.9, 8.1]) {
    const q = lin(t, a0, a0 + 0.55), fade = 1 - lin(t, a0 + 0.7, a0 + 1.2);
    if (q <= 0 || fade <= 0) continue;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 30; i++) {
      const ang = Math.PI + (R(i, 121) - 0.5) * 1.7;
      const dist = 70 + 230 * (1 - E.outCubic(q)) * (0.6 + 0.4 * R(i, 122)) + 140 * lin(t, a0 + 0.7, a0 + 1.2);
      const px = J.mouth[0] + Math.cos(ang) * dist, py = J.mouth[1] + Math.sin(ang) * dist * 0.8;
      const rr = 14 + 18 * R(i, 123), al = 0.28 * fade * Math.min(1, q * 3);
      const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(210,230,255,${al})`); gr.addColorStop(1, 'rgba(200,220,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(px, py, rr, 0, TAU); g.fill();
    }
    g.restore();
  }
  if (t > hit + 0.05 && t < 6.2) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) {
      const d = t - hit - 0.05 - R(i, 101) * 0.25; if (d < 0) continue;
      const v = 160 + R(i, 102) * 220, a = Math.PI + (R(i, 103) - 0.5) * 0.9;
      const px = J.mouth[0] + Math.cos(a) * v * d, py = J.mouth[1] + Math.sin(a) * v * d + 40 * d;
      const al = 0.22 * Math.exp(-d * 1.4), rr = 10 + d * 60;
      const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(210,230,255,${al})`); gr.addColorStop(1, 'rgba(200,220,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(px, py, rr, 0, TAU); g.fill();
    }
    g.restore();
  }
  g.restore();
}
function airMeter(g, t) {
  const vis = st(t, 4.3, 4.5) * (1 - st(t, 9.55, 9.8));
  if (vis <= 0) return;
  let v = t < 4.5 ? 1 : lerp(1, 0.1, E.outCubic(lin(t, 4.5, 5.3)));
  const tryA = bump(t, 7.25, 0.4), tryB = bump(t, 8.45, 0.4);
  v += 0.1 * tryA + 0.08 * tryB;
  const low = t > 4.6, fail = bump(t, 7.65, 0.25) + bump(t, 8.85, 0.25);
  const y = 1420, w = 760, x0 = W / 2 - w / 2;
  g.save(); g.globalAlpha = vis;
  g.fillStyle = 'rgba(4,6,10,0.7)'; M.rrect(g, x0 - 34, y - 78, w + 68, 128, 22); g.fill();
  txt(g, 'ВОЗДУХ В ЛЁГКИХ', x0, y - 26, DF(40), C.white, 'left', 2);
  const pct = `${Math.round(v * 100)}%`;
  txt(g, pct, x0 + w, y - 26, DF(46), low ? C.red : C.cold, 'right', 1);
  g.fillStyle = 'rgba(255,255,255,0.14)'; M.rrect(g, x0, y, w, 20, 10); g.fill();
  const col = low ? M.mix('#FF5A4E', '#FFFFFF', 0.5 * fail) : '#A7CCFF';
  g.fillStyle = col; g.shadowColor = col; g.shadowBlur = low ? 18 + 30 * fail : 10;
  M.rrect(g, x0, y, Math.max(20, w * v), 20, 10); g.fill();
  g.restore();
}
function sceneAfter(g, t) {   // 27.5..34.5: on the pitch again, what to do
  stadium(g, t, { pan: 260, hz: 1180, dim: 0.85 });
  // a single cone of light from above
  g.save(); g.globalCompositeOperation = 'lighter';
  const x = 760, gy = 1600;
  const cone = g.createLinearGradient(0, 200, 0, gy);
  cone.addColorStop(0, 'rgba(190,215,255,0.0)'); cone.addColorStop(1, 'rgba(190,215,255,0.12)');
  g.fillStyle = cone; g.beginPath(); g.moveTo(x - 60, 200); g.lineTo(x + 60, 200); g.lineTo(x + 380, gy + 40); g.lineTo(x - 380, gy + 40); g.closePath(); g.fill();
  const pool = g.createRadialGradient(x, gy, 10, x, gy, 400); pool.addColorStop(0, 'rgba(190,215,255,0.22)'); pool.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = pool; g.fillRect(x - 400, gy - 200, 800, 400);
  g.restore();
  const br = Math.sin((t - 27.5) * (t < 31 ? 3.2 : 2.0));
  let pose;
  if (t < 29.2) pose = lerpPose(P.KNEEL, P.KNEEL, 0);
  else if (t < 30.6) pose = lerpPose(P.KNEEL, P.KNEELUP, E.inOutCubic(lin(t, 29.2, 30.6)));
  else if (t < 33.3) pose = { ...P.KNEELUP };
  else pose = lerpPose(P.KNEELUP, P.STAND, E.inOutCubic(lin(t, 33.3, 34.4)));
  pose.tor += br * (t < 31 ? 3.5 : 2);
  figure(g, pose, { x, gy, f: -1, s: 0.95, L: [-0.2, -1], rimW: 8, glow: 26 });
  // tips
  const ti = (a) => E.outCubic(lin(t, a, a + 0.45));
  const out = st(t, 34.2, 34.5);
  g.save(); g.globalAlpha = 1 - out; g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 16;
  const k0 = ti(28.0);
  if (k0 > 0) { g.save(); g.beginPath(); g.rect(0, 300, W, 140); g.clip(); txt(g, 'ЧТО ДЕЛАТЬ?', 70, 420 + (1 - k0) * 120, DF(104), C.amber, 'left', 2); g.restore(); }
  const tips = [[28.8, '1', 'ПРИСЯДЬ,', 'подтяни колени к груди'], [30.0, '2', 'НЕ ПАНИКУЙ', 'это пройдёт'], [31.2, '3', 'ДЫШИ МЕДЛЕННО', 'короткими вдохами']];
  tips.forEach(([a, n, h, s], i) => {
    const k = ti(a); if (k <= 0) return;
    const y = 560 + i * 150, dx = (1 - k) * -60;
    g.globalAlpha = (1 - out) * k;
    g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); g.arc(104 + dx, y - 22, 30, 0, TAU); g.stroke();
    txt(g, n, 104 + dx, y - 7, DF(40), C.amber, 'center');
    txt(g, h, 158 + dx, y - 2, DF(60), C.white, 'left', 1.5);
    txt(g, s, 160 + dx, y + 40, UF(32), C.gray);
  });
  const kn = ti(32.2);
  if (kn > 0) { g.globalAlpha = (1 - out) * kn; txt(g, 'обычно проходит за 1–2 минуты', 72, 1030, UF(36), C.cold); }
  g.restore();
}
function sceneEnd(g, t) {
  stadium(g, t, { pan: 320, hz: 1250, dim: 0.45 });
  g.fillStyle = 'rgba(3,5,8,0.55)'; g.fillRect(0, 0, W, H);
  const lines = [['А У ТЕБЯ', C.white], ['ТАКОЕ', C.white], ['БЫЛО?', C.amber]];
  lines.forEach(([s, col], i) => {
    const k = E.outCubic(lin(t, 34.5 + i * 0.16, 34.95 + i * 0.16)); if (k <= 0) return;
    const y = 820 + i * 160;
    g.save(); g.beginPath(); g.rect(0, y - 170, W, 200); g.clip();
    g.shadowColor = i === 2 ? 'rgba(255,170,60,0.55)' : 'rgba(0,0,0,0)'; g.shadowBlur = 40;
    txt(g, s, W / 2, y + (1 - k) * 190, DF(176), col, 'center', 3); g.restore();
  });
  // light sweep across the question
  const sw = lin(t, 36.4, 37.6);
  if (sw > 0 && sw < 1) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const x = lerp(-300, W + 300, sw); const gr = g.createLinearGradient(x - 160, 0, x + 160, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,230,190,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 640, W, 520); g.restore();
  }
  const k = E.outCubic(lin(t, 35.6, 36.1));
  if (k > 0) {
    g.save(); g.globalAlpha = k;
    g.fillStyle = C.amber; g.fillRect(W / 2 - 60, 1180, 120, 5);
    txt(g, '@aigerim.bioteacher', W / 2, 1270 + (1 - k) * 30, UF(58, 800), C.white, 'center');
    txt(g, 'пиши в комментариях', W / 2, 1335 + (1 - k) * 30, UF(38), C.gray, 'center');
    g.restore();
  }
}

// ------------------------------------------------------------------ film
function drawCover(g) {
  sceneHit(g, 4.6);
  const gr = g.createLinearGradient(0, 0, 0, 1000); gr.addColorStop(0, 'rgba(0,0,0,0.8)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, 1000);
  g.save(); g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 20;
  const fit = (str, size) => { g.font = DF(size); g.letterSpacing = '3px'; const w = g.measureText(str).width; g.letterSpacing = '0px'; return w > 960 ? size * 960 / w : size; };
  const sz = Math.min(fit('ПОЧЕМУ ПОСЛЕ', 116), fit('УДАРА В ЖИВОТ', 116), fit('НЕЛЬЗЯ ВДОХНУТЬ?', 116));
  txt(g, 'ПОЧЕМУ ПОСЛЕ', W / 2, 420, DF(sz), C.white, 'center', 3);
  txt(g, 'УДАРА В ЖИВОТ', W / 2, 420 + sz * 1.08, DF(sz), C.white, 'center', 3);
  txt(g, 'НЕЛЬЗЯ ВДОХНУТЬ?', W / 2, 420 + sz * 2.16, DF(sz), C.amber, 'center', 3);
  txt(g, 'солнечное сплетение · биология', W / 2, 420 + sz * 2.16 + 78, UF(44, 800), C.cold, 'center');
  g.restore();
}

M.film({
  fonts: [DF(100), UF(40), UF(40, 800)],
  hits: HITS,
  samples: (t) => (t < 8.3 || t > 27.5 ? 8 : 5),
  async init() {
    await Promise.all([document.fonts.load(DF(100), 'ЁЖЯжё—«»'), document.fonts.load(UF(40), 'Жж'), document.fonts.load(UF(40, 800), 'Жж')]);
    GRAIN = mkCanvas(512, 512); const gc = GRAIN.getContext('2d'); const id = gc.createImageData(512, 512); const rnd = M.mulberry32(77);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (rnd() - 0.5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    gc.putImageData(id, 0, 0);
  },
  draw(g, u, t) {
    if (COVER) { drawCover(g); return; }
    const T = TT(t);
    if (t < 1.8) sceneKick(g, t);
    else if (t < 4.3) sceneFlight(g, t);
    else if (t < CUT + INS) sceneHit(g, t);
    else if ((t = T) < 27.5) {
      const scan = t < 8.1 ? lerp(180, H + 40, E.inOutSine(lin(t, 6.85, 8.1))) : null;
      const c = inside(g, t, { reveal: 1, scanY: scan });
      if (t >= 8.3) insideText(g, t, c);
    } else if (t < 34.5) sceneAfter(g, t);
    else if (t < 39.0) sceneEnd(g, t);
    else sceneKick(g, t - 40);
    // captions outside, badges
    if (!COVER) {
      caption(g, [['ФИНАЛ.'], ['ПОСЛЕДНЯЯ МИНУТА', C.amber]], 0.45, 1.75, t);
      caption(g, [['ПРЯМО'], ['В ЖИВОТ', C.amber]], 2.9, 4.25, t);
      const tr = u * M.GRID.period;   // real time (t is the shifted plan time after the cut)
      if (tr < CUT + INS) {
        caption(g, [['ОДИН МИГ —'], ['И ВОЗДУХА НЕТ', C.red]], 4.95, 6.55, tr, { y: 560 });
        caption(g, [['ПЫТАЕШЬСЯ'], ['ВДОХНУТЬ…', C.amber]], 6.75, 7.95, tr, { y: 560 });
        caption(g, [['…НО НЕ'], ['ПОЛУЧАЕТСЯ', C.red]], 8.05, 8.9, tr, { y: 560 });
        caption(g, [['ПОЧЕМУ?', C.amber]], 9.0, 9.75, tr, { y: 640, size: 150 });
        airMeter(g, tr);
      }
      if (tr > 0.5 && tr < CUT + INS) badge(g, 'rec', 'ЗАМЕДЛЕНИЕ ×10', tr, lin(tr, 0.5, 0.7));
      else if (t >= 6.8 && t < 8.3) badge(g, 'rew', 'ПЕРЕМОТКА', t);
      else if (t >= 8.3 && t < 23.0) badge(g, 'rec', t < 13.5 ? 'ЗАМЕДЛЕНИЕ ×20' : 'ВНУТРИ ТЕЛА', t);
      else if (t >= 23.0 && t < 27.5) {
        const sec = Math.round(lerp(3, 90, E.inOutSine(lin(t, 23.0, 27.0))));
        badge(g, 'ff', 'УСКОРЕНИЕ', t, 1 - st(t, 27.2, 27.5), `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
      }
    }
  },
  post(g, u, t) {
    // rewind tear: slices of the frame slide sideways
    const tear = t >= CUT + INS ? st(TT(t), 6.8, 6.9) * (1 - st(TT(t), 7.5, 7.9)) : 0;
    if (tear > 0) {
      const fr = Math.floor(t * 30);
      for (let i = 0; i < 10; i++) {
        const y = Math.floor(R(i + fr * 13, 4) * H), h = 16 + Math.floor(R(i + fr * 7, 9) * 90), dx = (R(i + fr * 5, 5) - 0.5) * 110 * tear;
        g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h);
      }
    }
    // vignette
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    // film grain
    if (GRAIN) {
      const fr = Math.floor(t * 60);
      g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.09;
      const ox = -Math.floor(R(fr, 111) * 512), oy = -Math.floor(R(fr, 112) * 512);
      for (let x = ox; x < W; x += 512) for (let y = oy; y < H; y += 512) g.drawImage(GRAIN, x, y);
      g.restore();
    }
    // watermark, every frame
    g.save(); g.font = UF(38); const wm = '@aigerim.bioteacher'; const ww = g.measureText(wm).width;
    g.fillStyle = 'rgba(0,0,0,0.35)'; M.rrect(g, W / 2 - ww / 2 - 46, 122, ww + 82, 62, 31); g.fill();
    g.fillStyle = C.amber; g.beginPath(); g.arc(W / 2 - ww / 2 - 18, 153, 8, 0, TAU); g.fill();
    g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 8; txt(g, wm, W / 2 - ww / 2 + 2, 166, UF(38), C.white); g.restore();
  },
});
