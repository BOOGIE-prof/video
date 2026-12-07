// Удар в солнечное сплетение — pixel-art reel. Hook: a ball hits a footballer in the stomach; rewind into a
// cross-section; time-lapse HUD (SLOW -> 1 сек -> 1 мин) shows the diaphragm spasm and recovery; back outside; loops.
// The scene is drawn at 270x480, quantized to a fixed palette with ordered dithering, upscaled x4 nearest-neighbour.
// Text/HUD are drawn at full resolution in pixel fonts. All timing is in seconds (score is 120 bpm, beat = 0.5 s).
import * as M from './lib/motion.js';
const { W, H, E, clamp, lerp, TAU, hash01 } = M;

const LW = 270, LH = 480, PXS = 4;
const PS = (s) => `400 ${s}px PS, UI`;            // Press Start 2P
const PX = (s, w = 700) => `${w} ${s}px PX, UI`;  // Pixelify Sans
const COVER = new URLSearchParams(location.search).has('cover');
const HITS = [[0, 'ball flying', 'whoosh', { len: 0.4, from: 800, to: 2600 }], [1, 'IMPACT', 'impact'], [1.05, 'thud', 'thud'], [1.6, 'caption', 'type', { n: 6, len: 0.6 }], [3.8, 'caption', 'type', { n: 6, len: 0.6 }],
  [4.4, 'reticle', 'tick'], [4.8, 'reticle lock', 'click'], [5.8, 'rewind', 'whoosh', { len: 1.4, from: 3200, to: 300 }],
  [7.2, 'inside', 'sub'], [8.8, 'label', 'click'], [9.6, 'label', 'click'], [10, 'ball pushes', 'riser', { len: 1.8 }], [11.6, 'slow impact', 'thud'], [12, 'air out', 'whoosh', { len: 0.8, from: 2600, to: 500 }], [12.2, 'label', 'click'],
  [12.8, 'plexus flash', 'blip', { pitch: 'E6' }], [13.2, 'spark', 'blip', { pitch: 'B6' }], [14, 'label', 'click'], [18, 'hud 1 sec', 'tick'], [18.2, 'caption', 'type', { n: 6, len: 0.6 }],
  [21, 'command', 'blip', { pitch: 'C6' }], [23, 'denied', 'tok', { pitch: 'C4' }], [26, 'command', 'blip', { pitch: 'C6' }], [28, 'denied', 'tok', { pitch: 'C4' }], [31, 'command', 'blip', { pitch: 'C6' }], [33, 'denied', 'tok', { pitch: 'C4' }],
  [34, 'hud 5 sec', 'tick'], [34.2, 'caption', 'type', { n: 6, len: 0.6 }], [40, 'hud 10 sec', 'tick'], [40.2, 'caption', 'type', { n: 6, len: 0.6 }], [45, 'hud 30 sec', 'tick'], [49, 'hud 1 min', 'bell', { pitch: 'E6' }], [49.4, 'caption', 'type', { n: 6, len: 0.6 }],
  [52.4, 'play', 'whoosh', { len: 1.0, from: 300, to: 3000 }], [54.4, 'dialog', 'pop', { pitch: 'G6' }], ...[55.6, 56.8, 58].map((b) => [b, 'tip', 'blip', { pitch: 'E6' }]), [61, 'stand up', 'boing'], [64, 'question', 'pop', { pitch: 'C6' }],
  [68, 'end card', 'swell'], [68.4, 'handle', 'bell', { pitch: 'G6' }], [74.4, 'ball again', 'whoosh', { len: 0.4, from: 800, to: 2600 }]];

// ---------------------------------------------------------------- palette + quantizer
const PAL_HEX = ['#07090F', '#0E1322', '#18203A', '#243256', '#33467A', '#4A5F96', '#5AA7E8', '#8CC8F2', '#C8E8FA', '#FFFFFF', '#D9DEE8', '#9AA3B5', '#5C6478',
  '#173F22', '#22602F', '#2F8040', '#48A34B', '#72C251', '#A9DD6E', '#6B3A26', '#A15E3E', '#D08A5E', '#F0B88A', '#FFDDBD',
  '#6E1E18', '#A8322A', '#E2533F', '#FF8A6A', '#172552', '#2B4396', '#3A0A14', '#6C1424', '#A3213A', '#D2425A', '#F2788C', '#B4507A', '#E08CAA', '#F8C2D4',
  '#4E201C', '#7E3628', '#C9785E', '#F0AE8E', '#7A5A0C', '#C9961A', '#FFD23F', '#FFF19A', '#E9DDBF', '#B3A27F', '#2FE07A', '#8FF0FF', '#38BDF8'];
const PAL = new Uint8Array(PAL_HEX.length * 3); PAL_HEX.forEach((h, i) => { const n = parseInt(h.slice(1), 16); PAL[i * 3] = n >> 16; PAL[i * 3 + 1] = (n >> 8) & 255; PAL[i * 3 + 2] = n & 255; });
const CACHE = new Int16Array(1 << 18).fill(-1);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
function nearest(r, g, b) { let best = 0, bd = 1e9; for (let i = 0; i < PAL_HEX.length; i++) { const dr = r - PAL[i * 3], dg = g - PAL[i * 3 + 1], db = b - PAL[i * 3 + 2]; const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; if (d < bd) { bd = d; best = i; } } return best; }
function quantize(img, dith = 22) { const d = img.data; for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const i = (y * LW + x) * 4, o = BAYER[(y & 3) * 4 + (x & 3)] * dith;
  const r = Math.max(0, Math.min(255, d[i] + o)), g = Math.max(0, Math.min(255, d[i + 1] + o)), b = Math.max(0, Math.min(255, d[i + 2] + o)); const k = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
  let p = CACHE[k]; if (p < 0) { p = nearest(r, g, b); CACHE[k] = p; } d[i] = PAL[p * 3]; d[i + 1] = PAL[p * 3 + 1]; d[i + 2] = PAL[p * 3 + 2]; d[i + 3] = 255; } }

// ---------------------------------------------------------------- low-res drawing helpers
const st = (t, a, b) => clamp((t - a) / (b - a));
const sp = (x) => (x <= 0 ? 0 : M.spring(x, M.SPRING.bouncy));
const step12 = (t) => Math.floor(t * 12);
function circ(g, x, y, r, c) { g.beginPath(); g.arc(x, y, Math.max(0.5, r), 0, TAU); g.fillStyle = c; g.fill(); }
function ell(g, x, y, rx, ry, c, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, TAU); g.fillStyle = c; g.fill(); }
function line(g, pts, w, c, cap = 'round') { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = c; g.lineCap = cap; g.lineJoin = 'round'; g.stroke(); }
function poly(g, pts, c) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = c; g.fill(); }
function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function bez(p0, p1, p2, n = 16) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]]); } return o; }

// ---------------------------------------------------------------- the footballer (side view, facing left)
function player(g, x, gy, o) {
  const { bend = 0, crouch = 0, face = 'ok', hands = 'side', breathe = 0, shake = 0 } = o;
  const c = crouch, sx = shake;
  const hip = [lerp(x, x - 6, c) + sx, lerp(gy - 62, gy - 36, c)], knee = [lerp(x - 2, x - 22, c), lerp(gy - 31, gy - 4, c)], foot = [lerp(x, x + 14, c), lerp(gy, gy - 2, c)];
  // back leg
  line(g, [[hip[0] + 5, hip[1]], [knee[0] + 7, knee[1]], [foot[0] + 8, foot[1] - 3]], 10, '#A15E3E');
  rect(g, foot[0] + 1, foot[1] - 7, 15, 6, '#0E1322');
  line(g, [hip, knee, [foot[0], foot[1] - 3]], 11, '#D08A5E');
  rect(g, foot[0] - 9, foot[1] - 7, 16, 7, '#07090F'); rect(g, knee[0] - 6, knee[1] + 4, 12, 10 * (1 - c), '#FFFFFF');
  // torso
  const dir = [-Math.sin(bend), -Math.cos(bend)], nrm = [-dir[1], dir[0]], L = 64, sh = [hip[0] + dir[0] * L, hip[1] + dir[1] * L];
  g.save(); g.translate(hip[0], hip[1]); g.rotate(-bend);
  g.beginPath(); g.roundRect(-17 - breathe, -L, 34 + breathe * 2, L + 4, 9); g.fillStyle = '#E2533F'; g.fill();
  rect(g, 6, -L + 6, 8, L - 4, '#A8322A'); rect(g, -17, -L + 18, 34, 4, '#FFFFFF');
  g.beginPath(); g.roundRect(-18, -6, 36, 24, 5); g.fillStyle = '#172552'; g.fill();
  g.restore();
  // head
  const hd = [sh[0] + dir[0] * 20, sh[1] + dir[1] * 20];
  g.save(); g.translate(hd[0], hd[1]); g.rotate(-bend * 0.7);
  circ(g, 0, 0, 17, '#F0B88A'); g.beginPath(); g.arc(0, 0, 17.5, -Math.PI * 0.95, Math.PI * 0.25); g.lineTo(0, -2); g.closePath(); g.fillStyle = '#2B1A12'; g.fill();
  circ(g, 6, 2, 4, '#D08A5E');
  if (face === 'pain') { line(g, [[-13, -4], [-7, -2]], 2, '#07090F'); ell(g, -11, 8, 4, 5, '#3A0A14'); }
  else if (face === 'shock') { rect(g, -14, -6, 6, 6, '#FFFFFF'); rect(g, -14, -5, 3, 3, '#07090F'); circ(g, -11, 8, 3.5, '#3A0A14'); }
  else if (face === 'smile') { rect(g, -13, -5, 4, 4, '#07090F'); line(g, [[-15, 6], [-11, 9], [-6, 7]], 2, '#6E1E18'); }
  else { rect(g, -13, -5, 4, 4, '#07090F'); line(g, [[-14, 8], [-8, 8]], 2, '#6E1E18'); }
  g.restore();
  // arm
  let hand;
  if (hands === 'belly') hand = [hip[0] + dir[0] * 26 + nrm[0] * -14, hip[1] + dir[1] * 26 + nrm[1] * -14];
  else if (hands === 'thumb') hand = [sh[0] - 10, sh[1] - 34];
  else if (hands === 'knee') hand = [knee[0] - 4, knee[1] - 8];
  else hand = [sh[0] + dir[0] * -50 + 2, sh[1] + dir[1] * -50];
  const elbow = hands === 'thumb' ? [sh[0] - 22, sh[1] - 8] : [lerp(sh[0], hand[0], 0.5) + nrm[0] * 8 + 6, lerp(sh[1], hand[1], 0.5) + nrm[1] * 8];
  line(g, [[sh[0] + 2, sh[1] + 6], elbow, hand], 9, '#E0A070'); rect(g, sh[0] - 4, sh[1] + 2, 12, 12, '#E2533F');
  circ(g, hand[0], hand[1], 5.5, '#F0B88A'); if (hands === 'thumb') rect(g, hand[0] - 2, hand[1] - 11, 4, 8, '#F0B88A');
  return { head: hd, belly: [hip[0] + dir[0] * 26 + nrm[0] * -16, hip[1] + dir[1] * 26 + nrm[1] * -16], mouth: [hd[0] - 12, hd[1] + 8] };
}
function ball(g, x, y, r, rot) { circ(g, x, y + r * 0.9, r * 0.9, 'rgba(0,0,0,0)'); circ(g, x, y, r, '#FFFFFF'); g.save(); g.translate(x, y); g.rotate(rot);
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; circ(g, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.22, '#18203A'); } circ(g, 0, 0, r * 0.28, '#18203A'); g.restore();
  g.beginPath(); g.arc(x, y, r, 0.2, 1.9); g.lineWidth = 2; g.strokeStyle = '#9AA3B5'; g.stroke(); }
function field(g, t) {
  const sky = g.createLinearGradient(0, 0, 0, 170); sky.addColorStop(0, '#5AA7E8'); sky.addColorStop(1, '#C8E8FA'); g.fillStyle = sky; g.fillRect(-200, -200, LW + 400, 370);
  [[40, 40], [180, 70], [120, 25]].forEach(([x, y], i) => { const xx = ((x + t * 4 + i * 30) % 330) - 30; ell(g, xx, y, 22, 7, '#FFFFFF'); ell(g, xx + 12, y - 5, 12, 7, '#FFFFFF'); });
  rect(g, -200, 118, LW + 400, 90, '#243256');
  for (let r = 0; r < 7; r++) for (let i = -40; i < 80; i++) { const h = hash01(i * 13 + r, 5); rect(g, i * 6 + (r % 2) * 3, 124 + r * 11, 4, 6, ['#E2533F', '#FFD23F', '#FFFFFF', '#38BDF8', '#F0B88A', '#A15E3E'][(h * 6) | 0]); }
  rect(g, -200, 200, LW + 400, 300, '#2F8040'); for (let i = -4; i < 10; i++) rect(g, i * 60, 200, 30, 300, '#48A34B');
  rect(g, -200, 262, LW + 400, 3, '#E8F0E8');
}

// ---------------------------------------------------------------- the inside: sagittal cross-section (front = left)
const HEART_T = (() => { const a = []; let t = 0.9; while (t < 26) { const rate = t < 8 ? 1.5 : t < 20 ? 1.5 - 0.5 * Math.min(1, (t - 8) / 8) : 1.0 + 0.4 * Math.min(1, (t - 20) / 6); a.push(t); t += 1 / rate; } return a; })();
const GASPS = [[20.4, 6], [21.6, 8], [22.9, 11], [24.2, 14], [25.6, 17]];
function indent(t) { return t < 5 ? 0 : t < 6 ? E.outCubic(st(t, 5, 6)) : t < 6.6 ? 1 : t < 8 ? 1 - E.inOutCubic(st(t, 6.6, 8)) : 0; }
function diaphragmOff(t) {
  const I = indent(t);
  if (t < 5) return 4 * Math.sin(t * 2.2);
  if (t < 6.6) return lerp(4 * Math.sin(5 * 2.2), -22, I);
  const jit = (hash01(step12(t), 3) - 0.5) * 2.4;
  if (t < 20) return -20 + (t > 7 ? jit : 0) + 2 * Math.max(0, ...[10.5, 13, 15.5].map((c) => Math.exp(-((t - c - 1) ** 2) * 30)));
  let base = lerp(-20, -4, st(t, 20, 25.6)), g = 0; GASPS.forEach(([c, a]) => { if (t > c) g += a * Math.exp(-(t - c) * 2.2) * Math.min(1, (t - c) * 8); });
  if (t < 25.6) return base + g + jit * (1 - st(t, 20, 24));
  return lerp(base + g, 9 * Math.sin((t - 25.6) * 2.1), st(t, 25.6, 26.6));
}
function inside(g, t) {
  rect(g, 0, 0, LW, LH, '#0E1322');
  const I = indent(t), D = diaphragmOff(t), Ls = 1 + 0.008 * D;
  const wallX = (y) => 26 + 46 * I * Math.exp(-(((y - 300) / 46) ** 2));
  // body silhouette
  const front = []; for (let y = 30; y <= 480; y += 6) front.push([wallX(y) - (y < 260 ? 6 * Math.sin((y - 30) / 230 * Math.PI) : 0), y]);
  poly(g, [...front, [252, 480], [252, 30]], '#F0B88A');
  poly(g, [...front.map(([x, y]) => [x + 5, y]), [246, 480], [246, 30]], '#F2788C');
  line(g, front.filter(([, y]) => y > 255).map(([x, y]) => [x + 8, y]), 6, '#A3213A');
  // spine + aorta
  for (let y = 34; y < 480; y += 18) { rect(g, 226, y, 22, 14, '#E9DDBF'); rect(g, 226, y + 14, 22, 4, '#B3A27F'); }
  line(g, [[212, 30], [212, 480]], 12, '#A3213A'); line(g, [[209, 30], [209, 480]], 3, '#D2425A');
  // trachea
  line(g, [[150, 0], [150, 108]], 14, '#E08CAA'); for (let y = 6; y < 104; y += 9) line(g, [[143, y], [157, y]], 2, '#F8C2D4');
  // lungs (scale about their bottom)
  g.save(); g.translate(132, 250); g.scale(1 + (Ls - 1) * 0.6, Ls); g.translate(-132, -250);
  ell(g, 132, 176, 82, 78, '#E08CAA'); for (let i = 0; i < 70; i++) { const a = hash01(i, 9) * TAU, r = Math.sqrt(hash01(i, 10)) * 70; circ(g, 132 + Math.cos(a) * r * 1.05, 176 + Math.sin(a) * r * 0.95, 3, '#B4507A'); }
  line(g, [[150, 108], [130, 140], [112, 170]], 5, '#F8C2D4'); line(g, [[150, 108], [168, 150], [178, 185]], 5, '#F8C2D4');
  g.restore();
  // ribs (front + back)
  for (let i = 0; i < 7; i++) { const y = 96 + i * 24; line(g, [[wallX(y) + 6, y], [wallX(y) + 22, y + 9]], 6, '#E9DDBF'); line(g, [[224, y + 2], [204, y + 12]], 6, '#E9DDBF'); }
  // heart
  const hb = HEART_T.reduce((s, h) => s + (t > h ? Math.exp(-(t - h) * 9) : 0), 0); ell(g, 92, 214, 28 + hb * 4, 22 + hb * 3, '#A3213A', -0.5); ell(g, 86, 208, 10, 7, '#D2425A', -0.5);
  // phrenic nerve (brain -> diaphragm)
  const dTop = 232 + D;
  line(g, [[122, 0], [116, 80], [126, 170], [128, dTop]], 2, '#C9961A');
  // diaphragm dome
  const dome = bez([wallX(262) + 8, 262 + D * 0.5], [130, dTop - 30], [244, 280 + D * 0.5], 24);
  const spasm = t > 7 && t < 21; const dc = spasm && step12(t) % 2 ? '#F2788C' : '#D2425A';
  line(g, dome, 11, '#6C1424'); line(g, dome, 7, dc);
  // abdomen organs (pushed by the ball)
  const dx = 26 * I, dy = -8 * I;
  poly(g, [[wallX(272) + 10, 272 + D * 0.5], [150, 254 + D * 0.7], [150, 300], [100, 330], [wallX(330) + 8, 330]], '#7E3628');
  ell(g, 112 + dx, 322 + dy, 36, 26, '#C9785E', 0.4); ell(g, 104 + dx, 316 + dy, 22, 13, '#F0AE8E', 0.4);
  for (let k = 0; k < 5; k++) { const y = 372 + k * 20, pts = []; for (let x = 40; x <= 196; x += 6) pts.push([x + wallX(y) - 26 + dx * 0.4, y + Math.sin(x / 10 + k) * 6]); line(g, pts, 11, '#C9785E'); line(g, pts, 7, '#F0AE8E'); }
  // solar plexus: a web of nerves in front of the aorta
  const glow = t > 6.2 && t < 21 ? 0.6 + 0.4 * Math.sin(t * 10) : t > 6.2 ? Math.max(0, 1 - (t - 21) / 3) * 0.5 : 0;
  const PCX = 190, PCY = 300;
  if (glow > 0) { const gr = g.createRadialGradient(PCX, PCY, 2, PCX, PCY, 46); gr.addColorStop(0, `rgba(255,241,154,${0.9 * glow})`); gr.addColorStop(1, 'rgba(255,210,63,0)'); g.fillStyle = gr; g.fillRect(PCX - 50, PCY - 50, 100, 100); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, r = 16 + hash01(i, 4) * 16; line(g, [[PCX, PCY], [PCX + Math.cos(a) * r * 0.6, PCY + Math.sin(a) * r * 0.6 + 3], [PCX + Math.cos(a) * r, PCY + Math.sin(a) * r]], 2, '#FFD23F'); }
  circ(g, PCX - 4, PCY - 2, 6, '#FFD23F'); circ(g, PCX + 6, PCY + 5, 5, '#FFD23F'); circ(g, PCX - 1, PCY - 3, 2.5, '#FFF19A');
  // sparks from the plexus to the diaphragm
  if (t > 6.4 && t < 20) for (let k = 0; k < 6; k++) { const ph = ((t - 6.4) * 1.3 + k / 6) % 1, p = bez([PCX, PCY], [175, 262], [lerp(130, 230, hash01(k, 7)), 262 + D * 0.5], 10)[Math.floor(ph * 10)]; rect(g, p[0] - 1, p[1] - 1, 3, 3, '#FFF19A'); }
  // brain commands down the phrenic nerve
  [10.5, 13, 15.5, 20.2].forEach((c, ci) => { const p = st(t, c, c + 1); if (p <= 0 || p >= 1) return; const y = lerp(0, dTop, p); for (let j = 0; j < 3; j++) rect(g, lerp(122, 127, y / dTop) - 2, y - j * 7, 5, 5, ci === 3 ? '#2FE07A' : j ? '#2FE07A' : '#8FF0FF'); });
  [11.5, 14, 16.5].forEach((c) => { const k = st(t, c, c + 0.15) * (1 - st(t, c + 0.9, c + 1.2)); if (k <= 0) return; g.save(); g.globalAlpha = k; line(g, [[118, dTop - 22], [138, dTop - 2]], 5, '#E2533F', 'square'); line(g, [[138, dTop - 22], [118, dTop - 2]], 5, '#E2533F', 'square'); g.restore(); });
  // the ball (slow motion)
  if (t > 4 && t < 8.6) { const bx = t < 5 ? lerp(-90, -40, E.outCubic(st(t, 4, 5))) : -40 + 44 * I, by = 300; ball(g, bx, by, 62, t * 0.3); }
  // pressure wave
  if (t > 5.6 && t < 6.9) { const p = st(t, 5.6, 6.9); g.save(); g.globalAlpha = 1 - p; g.beginPath(); g.arc(60, 300, 20 + p * 150, -1.2, 1.2); g.lineWidth = 4; g.strokeStyle = '#FFFFFF'; g.stroke(); g.restore(); }
  // air: out on the hit, in on gasps / breaths
  if (t > 5.7 && t < 7.4) for (let k = 0; k < 26; k++) { const p = (t - 5.7) * 1.4 - k * 0.04; if (p < 0 || p > 1) continue; rect(g, 146 + (hash01(k, 2) - 0.5) * 10, lerp(150, -10, E.inQuad(p)), 3, 3, k % 2 ? '#8FF0FF' : '#FFFFFF'); }
  GASPS.forEach(([c, a]) => { for (let k = 0; k < a; k++) { const p = (t - c) * 2.4 - k * 0.05; if (p < 0 || p > 1) continue; rect(g, 146 + (hash01(k, c | 0) - 0.5) * 10, lerp(-5, 140, E.outQuad(p)), 3, 3, '#8FF0FF'); } });
  if (t > 25.6) for (let k = 0; k < 30; k++) { const ph = ((t - 25.6) * 2.1 / TAU + k / 30) % 1; const inh = Math.cos((t - 25.6) * 2.1) > 0; rect(g, 146 + (hash01(k, 77) - 0.5) * 10, inh ? lerp(0, 120, ph) : lerp(120, 0, ph), 3, 3, '#8FF0FF'); }
  return { dome: [130, dTop - 15], lungs: [70, 150], trachea: [150, 40], plexus: [PCX, PCY], heart: [92, 214], nerve: [120, 90] };
}

// ---------------------------------------------------------------- full-res text
function txt(ctx, s, x, y, f, col = '#FFFFFF', al = 'left', ol = 8) { ctx.save(); ctx.font = f; ctx.textAlign = al; ctx.lineJoin = 'miter'; ctx.miterLimit = 2; ctx.lineWidth = ol; ctx.strokeStyle = '#07090F'; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore(); }
function caption(ctx, lines, k, t0, t) { if (k <= 0) return; const n = Math.floor((t - t0) * 40); let used = 0; ctx.save(); ctx.globalAlpha = k;
  lines.forEach(([s, col], i) => { const vis = s.slice(0, Math.max(0, n - used)); used += s.length; txt(ctx, vis, 56, 330 + i * 50, PS(34), col || '#FFFFFF', 'left', 10); }); ctx.restore(); }
function label(ctx, k, s, sub, ax, ay, lx, ly, col = '#FFFFFF') {
  if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 2);
  const ex = lerp(ax, lx, clamp(k * 1.6)), ey = lerp(ay, ly, clamp(k * 1.6)); ctx.fillStyle = '#07090F'; ctx.fillRect(Math.round(ax) - 8, Math.round(ay) - 8, 16, 16); ctx.fillStyle = col; ctx.fillRect(Math.round(ax) - 4, Math.round(ay) - 4, 8, 8);
  ctx.strokeStyle = '#07090F'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
  if (k > 0.5) { const al = lx < ax ? 'right' : 'left', dx = al === 'right' ? -10 : 10; txt(ctx, s, lx + dx, ly + 12, PX(40), col, al); if (sub) txt(ctx, sub, lx + dx, ly + 54, PX(32, 500), '#C8E8FA', al); }
  ctx.restore();
}
function hud(ctx, kind, s, a = 1) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; const x = 56, y = 256; ctx.fillStyle = '#07090F'; ctx.fillRect(x - 8, y - 30, 30 + (kind === 'ff' || kind === 'rew' ? 26 : 0) + s.length * 24 + 26, 44);
  ctx.fillStyle = '#FFFFFF'; const tri = (x0, dir) => { for (let i = 0; i < 6; i++) { const h = 24 - i * 4; ctx.fillRect(dir > 0 ? x0 + i * 4 : x0 - i * 4, y - 20 + i * 2, 4, h); } };
  if (kind === 'play') tri(x, 1); if (kind === 'ff') { tri(x, 1); tri(x + 24, 1); } if (kind === 'rew') { tri(x + 20, -1); tri(x + 44, -1); }
  ctx.font = PS(24); ctx.fillText(s, x + (kind === 'play' ? 34 : 60), y); ctx.restore(); }
function airMeter(ctx, v, t, a = 1) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; const x = 1024, y = 256; const low = v < 0.35, blink = low && step12(t) % 6 < 3;
  ctx.fillStyle = '#07090F'; ctx.fillRect(x - 300, y - 30, 308, 92); txt(ctx, 'ВОЗДУХ', x - 290, y + 2, PS(22), low ? (blink ? '#FF8A6A' : '#FFFFFF') : '#8FF0FF', 'left', 0);
  for (let i = 0; i < 10; i++) { ctx.fillStyle = i < Math.round(v * 10) ? (low ? '#E2533F' : '#38BDF8') : '#243256'; ctx.fillRect(x - 290 + i * 28, y + 18, 22, 26); } ctx.restore(); }
function dialog(ctx, k, title, lines, t0, t) { if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 2); const y0 = 480 + (1 - E.outCubic(clamp(k))) * 80, h = 110 + lines.length * 62;
  ctx.fillStyle = '#07090F'; ctx.fillRect(44, y0 - 8, 992, h + 16); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(52, y0, 976, h); ctx.fillStyle = '#18203A'; ctx.fillRect(60, y0 + 8, 960, h - 16);
  txt(ctx, title, 92, y0 + 72, PS(32), '#FFD23F', 'left', 0); let n = Math.floor((t - t0) * 30);
  lines.forEach((l, i) => { const vis = l.slice(0, Math.max(0, n)); n -= l.length + 4; ctx.fillStyle = '#FFD23F'; if (vis.length) ctx.fillRect(92, y0 + 112 + i * 62, 14, 14); txt(ctx, vis, 126, y0 + 128 + i * 62, PX(40, 600), '#FFFFFF', 'left', 0); });
  if (step12(t) % 8 < 5) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(980, y0 + h - 40, 20, 12); ctx.fillRect(984, y0 + h - 28, 12, 6); } ctx.restore(); }
function glitch(ctx, k, t) { if (k <= 0) return; const f = step12(t * 2);
  for (let i = 0; i < 9; i++) { const y = Math.floor(hash01(f * 31 + i, 3) * H), h = 20 + Math.floor(hash01(f * 17 + i, 5) * 90), dx = (hash01(f * 7 + i, 8) - 0.5) * 160 * k; ctx.drawImage(ctx.canvas, 0, y, W, h, dx, y, W, h); }
  ctx.save(); ctx.globalAlpha = 0.25 * k; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(ctx.canvas, 8 * k, 0); ctx.restore();
  ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.35 * k})`; for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 4); ctx.fillStyle = `rgba(255,255,255,${0.5 * k})`; for (let i = 0; i < 4; i++) ctx.fillRect(0, hash01(f + i, 11) * H, W, 3); ctx.restore(); }

// ---------------------------------------------------------------- the film
let LR = null, lg = null, CAM = { s: 1, fx: 0, fy: 0, ax: 0, ay: 0 };
const Lp = (x, y) => [((x - CAM.fx) * CAM.s + CAM.ax) * PXS, ((y - CAM.fy) * CAM.s + CAM.ay) * PXS];
M.film({
  fonts: [PS(30), PX(30, 500), PX(30, 600), PX(30, 700), '700 30px UI'],
  hits: HITS, samples: 1,
  async init() {
    await Promise.all([PS(30), PX(30, 500), PX(30, 600), PX(30, 700), '700 30px UI'].map((f) => document.fonts.load(f, 'Удар ВОЗДУХ abc ёЁ !?')));
    LR = document.createElement('canvas'); LR.width = LW; LR.height = LH; lg = LR.getContext('2d', { willReadFrequently: true });
  },
  draw(ctx, u, t) {
    const g = lg; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    // ---------- which world, and its own clock
    const loopT = t > 37.0 ? t - 38 : t;                  // the last second replays the opening (seamless loop)
    let world = 'out', tw = loopT, outPhase = 1;
    if (!COVER) {
      if (loopT >= 3.6 && loopT < 26.6) world = 'in';
      else if (loopT >= 26.6) outPhase = 2;
      if (loopT >= 2.9 && loopT < 3.6) tw = 2.9 - (loopT - 2.9) * 3;   // rewind
    }
    let marks = {};
    if (COVER) { world = 'cover'; }
    if (world === 'out' || world === 'cover') {
      const T0 = world === 'cover' ? 0.62 : tw;
      // camera: zoom on the belly before the rewind
      const zq = outPhase === 1 && world !== 'cover' ? E.inOutCubic(st(loopT, 2.2, 2.9)) : 0, zs = 1.5 * Math.exp(zq * Math.log(2.2));
      const shake = outPhase === 1 && T0 > 0.5 && T0 < 0.9 ? (hash01(step12(T0 * 2), 4) - 0.5) * 6 * (1 - st(T0, 0.5, 0.9)) : 0;
      g.save(); g.translate(lerp(150, 135, zq) + shake, lerp(270, 300, zq)); g.scale(zs, zs); g.translate(-150, lerp(-330, -305, zq));
      field(g, T0);
      let pose;
      if (outPhase === 1) { const hit = T0 > 0.5; pose = { bend: hit ? 0.55 * sp(T0 - 0.5) : 0, crouch: hit ? 0.25 * sp(T0 - 0.7) : 0, face: !hit ? 'ok' : T0 < 0.95 ? 'shock' : 'pain', hands: hit && T0 > 0.6 ? 'belly' : 'side', shake: T0 > 1.2 ? (step12(T0) % 2 ? 0.8 : -0.8) : 0 }; }
      else { const up = E.inOutCubic(st(loopT, 30.5, 31.5)); pose = { bend: lerp(0.35, 0, up), crouch: lerp(1, 0, up), face: loopT > 31.5 ? 'smile' : 'pain', hands: loopT > 32 && loopT < 34.5 ? 'thumb' : loopT < 30.5 ? 'knee' : 'side', breathe: loopT < 31 ? 1.5 * Math.max(0, Math.sin(loopT * 4)) : 0 }; }
      if (world === 'cover') pose = { bend: 0.5, crouch: 0.2, face: 'pain', hands: 'belly' };
      const pl = player(g, 172, 432, pose);
      // ball
      if (outPhase === 1 || loopT > 36.5) { const bt = outPhase === 1 ? T0 : t - 38; let bx, by;
        if (bt < 0.5) { const p = (bt + 0.3) / 0.8; bx = lerp(20, 146, p); by = lerp(250, 298, p) - Math.sin(p * Math.PI) * 18; }
        else { const q = bt - 0.5; bx = 146 - 150 * q; by = Math.min(420, 298 - 120 * q + 260 * q * q); }
        if (world === 'cover') { bx = pl.belly[0] - 12; by = pl.belly[1] + 4; }
        ball(g, bx, by, 13, -bt * 9); }
      // impact burst + air puff
      if (outPhase === 1 && T0 > 0.5 && T0 < 0.85) { const p = st(T0, 0.5, 0.85); g.save(); g.globalAlpha = 1 - p; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r1 = 16 + p * 30, r2 = r1 + 12; line(g, [[140 + Math.cos(a) * r1, 300 + Math.sin(a) * r1], [140 + Math.cos(a) * r2, 300 + Math.sin(a) * r2]], 4, i % 2 ? '#FFD23F' : '#FFFFFF', 'square'); } g.restore(); }
      if (outPhase === 1 && T0 > 0.55 && T0 < 1.6) for (let k = 0; k < 6; k++) { const p = st(T0, 0.55 + k * 0.05, 1.4 + k * 0.05); if (p <= 0 || p >= 1) continue; circ(g, pl.mouth[0] - p * 40 - k * 4, pl.mouth[1] - k * 3 + p * 6, 4 + p * 3 - k * 0.3, `rgba(255,255,255,${0.9 * (1 - p)})`); }
      if (((outPhase === 1 && T0 > 1.2) || (outPhase === 2 && loopT < 31)) && world !== 'cover') for (let k = 0; k < 2; k++) { const p = ((loopT * 0.8 + k * 0.5) % 1); rect(g, pl.head[0] + 14 + k * 6, pl.head[1] - 14 + p * 22, 3, 5, '#8FF0FF'); }
      // reticle
      if (outPhase === 1 && loopT > 2.2 && world !== 'cover') { const p = E.outCubic(st(loopT, 2.2, 2.4)), r = lerp(46, 18, p), cx = 150, cy = 304, c = step12(loopT) % 2 ? '#FFFFFF' : '#FFD23F';
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { line(g, [[cx + sx * r, cy + sy * r + -sy * 7], [cx + sx * r, cy + sy * r], [cx + sx * r - sx * 7, cy + sy * r]], 3, c, 'square'); }); }
      g.restore();
      marks = { head: [(pl.head[0] - 150) * zs + lerp(150, 135, zq), (pl.head[1] - lerp(330, 305, zq)) * zs + lerp(270, 300, zq)] };
    } else {
      const kz = E.inOutCubic(st(tw, 8.6, 9.6)) * (1 - E.inOutCubic(st(tw, 19.4, 20.4)));
      CAM = { s: 1 + 0.45 * kz, fx: 135, fy: 240, ax: 135, ay: lerp(240, 262, kz) };
      g.save(); g.translate(CAM.ax, CAM.ay); g.scale(CAM.s, CAM.s); g.translate(-CAM.fx, -CAM.fy); inside(g, tw); g.restore();
    }
    // ---------- quantize + upscale
    const img = g.getImageData(0, 0, LW, LH); quantize(img); g.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(LR, 0, 0, W, H);
    const L = (p) => [p[0] * PXS, p[1] * PXS];

    if (COVER) {
      ctx.fillStyle = 'rgba(7,9,15,0.35)'; ctx.fillRect(0, 230, W, 330);
      txt(ctx, 'ПОЧЕМУ ПОСЛЕ', 540, 330, PS(50), '#FFFFFF', 'center', 12); txt(ctx, 'УДАРА В ЖИВОТ', 540, 400, PS(50), '#FFFFFF', 'center', 12); txt(ctx, 'НЕЛЬЗЯ ВДОХНУТЬ?', 540, 470, PS(50), '#FFD23F', 'center', 12);
      txt(ctx, 'солнечное сплетение', 540, 1560, PX(64), '#FFFFFF', 'center', 12);
    } else if (world === 'out') {
      if (outPhase === 1) {
        caption(ctx, [['МЯЧ ПОПАЛ В'], ['СОЛНЕЧНОЕ', '#FFD23F'], ['СПЛЕТЕНИЕ...', '#FFD23F']], st(loopT, 0.8, 0.85) * (1 - st(loopT, 1.85, 1.95)), 0.8, loopT);
        caption(ctx, [['...И ВДОХНУТЬ'], ['НЕВОЗМОЖНО.'], ['ПОЧЕМУ?', '#FFD23F']], st(loopT, 1.9, 1.95) * (1 - st(loopT, 2.85, 2.9)), 1.9, loopT);
        if (loopT > 0.6 && loopT < 1.3) { const [hx, hy] = L(marks.head); txt(ctx, '!!', hx + 10, hy - 90 - sp(loopT - 0.6) * 10, PS(56), '#FFD23F', 'center', 10); }
        airMeter(ctx, loopT < 0.5 ? 1 : lerp(1, 0.2, st(loopT, 0.5, 0.8)), t, st(loopT, 0.9, 1.1));
        if (loopT >= 2.9) { hud(ctx, 'rew', 'ПЕРЕМОТКА'); glitch(ctx, 0.6 + 0.4 * Math.sin(t * 20), t); }
      } else {
        hud(ctx, 'play', 'СНАРУЖИ', 1 - st(loopT, 28.5, 29));
        airMeter(ctx, lerp(0.75, 1, st(loopT, 26.6, 30)), t, 1 - st(loopT, 29.5, 30));
        dialog(ctx, st(loopT, 27.2, 27.6) * (1 - st(loopT, 31.6, 31.9)), 'ЧТО ДЕЛАТЬ?', ['присядь, подтяни колени', 'не паникуй, дыши медленно', 'через 1–2 минуты пройдёт'], 27.6, loopT);
        caption(ctx, [['А У ТЕБЯ'], ['ТАКОЕ БЫЛО?', '#FFD23F']], st(loopT, 32, 32.05) * (1 - st(loopT, 33.9, 34)), 32, loopT);
        const ke = st(loopT, 34, 34.4) * (1 - st(loopT, 36.6, 37));
        if (ke > 0) { ctx.save(); ctx.globalAlpha = ke * 0.78; ctx.fillStyle = '#07090F'; ctx.fillRect(0, 0, W, H); ctx.restore(); ctx.save(); ctx.globalAlpha = ke;
          txt(ctx, 'ПИШИ В', 540, 820, PS(44), '#FFFFFF', 'center', 0); txt(ctx, 'КОММЕНТАРИЯХ', 540, 884, PS(44), '#FFD23F', 'center', 0);
          txt(ctx, '@aigerim.bioteacher', 540, 1040, PX(64), '#FFFFFF', 'center', 0); txt(ctx, 'биология в пикселях', 540, 1110, PX(40, 500), '#8FF0FF', 'center', 0); ctx.restore(); }
      }
    } else {
      // ---------- inside: labels, HUD, captions
      const D = diaphragmOff(tw), dTop = 232 + D;
      const hudKind = tw < 9 ? ['play', 'ЗАМЕДЛЕННО'] : tw < 17 ? ['ff', '1 СЕК'] : tw < 20 ? ['ff', '5 СЕК'] : tw < 22.5 ? ['ff', '10 СЕК'] : tw < 24.5 ? ['ff', '30 СЕК'] : tw < 26.2 ? ['ff', '1 МИН'] : ['play', 'СНАРУЖИ'];
      hud(ctx, hudKind[0], hudKind[1]);
      const air = tw < 5.7 ? 1 : tw < 7 ? lerp(1, 0.2, st(tw, 5.7, 7)) : tw < 20 ? 0.2 - 0.1 * st(tw, 7, 20) : lerp(0.1, 1, st(tw, 20.3, 25.8));
      airMeter(ctx, air, t);
      const lk = (a, b) => st(tw, a, a + 0.5) * (1 - st(tw, b - 0.3, b));
      label(ctx, lk(4.4, 9), 'ДИАФРАГМА', 'главная мышца вдоха', ...Lp(130, dTop - 12), 600, 1120);
      label(ctx, lk(4.8, 9), 'ЛЁГКИЕ', null, ...Lp(80, 150), 470, 560);
      label(ctx, lk(6.1, 9), 'ВОЗДУХ ВЫБИТ', null, ...Lp(150, 60), 760, 330, '#8FF0FF');
      label(ctx, lk(7.0, 17), 'СОЛНЕЧНОЕ', 'СПЛЕТЕНИЕ — узел нервов', ...Lp(186, 300), 600, 1480, '#FFD23F');
      label(ctx, lk(10.6, 16.6), 'МОЗГ: "ВДОХ!"', 'команда по нерву', ...Lp(124, 150), 600, 560, '#2FE07A');
      label(ctx, lk(17.4, 20), 'БОЛЬ, ТОШНОТА', 'слабость', ...Lp(186, 300), 600, 1480, '#FFD23F');
      label(ctx, lk(20.4, 25), 'КОРОТКИЕ ВДОХИ', null, ...Lp(150, 70), 700, 560, '#8FF0FF');
      const ck = (a, b) => st(tw, a, a + 0.05) * (1 - st(tw, b - 0.1, b));
      caption(ctx, [['ДИАФРАГМА'], ['В СПАЗМЕ', '#FF8A6A']], ck(9.1, 13), 9.1, tw);
      caption(ctx, [['ОНА НЕ'], ['СЛУШАЕТСЯ', '#FF8A6A'], ['МОЗГА']], ck(13.1, 17), 13.1, tw);
      caption(ctx, [['НЕТ ДВИЖЕНИЯ —'], ['НЕТ ВДОХА', '#FF8A6A']], ck(17.1, 20.1), 17.1, tw);
      caption(ctx, [['СПАЗМ'], ['ОТПУСКАЕТ', '#2FE07A']], ck(20.2, 24.4), 20.2, tw);
      caption(ctx, [['ДЫХАНИЕ'], ['ВЕРНУЛОСЬ', '#2FE07A']], ck(24.6, 26.4), 24.6, tw);
      if (tw < 4.0) glitch(ctx, 1 - st(tw, 3.6, 4.0), t);
      if (tw > 26.2) glitch(ctx, st(tw, 26.2, 26.6), t);
    }
    // watermark on every frame: a pixel tag
    { const wm = '@aigerim.bioteacher'; ctx.save(); ctx.font = PX(36); const ww = ctx.measureText(wm).width + 76, x0 = Math.round(540 - ww / 2), y0 = 144;
      ctx.fillStyle = '#07090F'; ctx.fillRect(x0 - 4, y0 - 4, ww + 8, 64); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x0, y0, ww, 56); ctx.fillStyle = '#18203A'; ctx.fillRect(x0 + 4, y0 + 4, ww - 8, 48);
      ctx.fillStyle = '#E2533F'; ctx.fillRect(x0 + 22, y0 + 20, 16, 16); txt(ctx, wm, x0 + 52, y0 + 40, PX(36), '#FFFFFF', 'left', 0); ctx.restore(); }
  },
});
