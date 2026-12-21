# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "soundfile"]
# ///
"""Score for «Засыпай с 22 до 23» v3 — upbeat, bright chill-house so the text-only reel keeps moving. 118 BPM, D major
(D - A - Bm - G). Four-on-the-floor kick, claps on 2 & 4, offbeat open hats, bouncy offbeat bass, syncopated
pluck chords (3-3-2), side-chained supersaw pad, a catchy pluck lead. Arrangement follows the caption beats in
voice.json, snapped to bars: intro build -> drop on the first explainer, a short breakdown on deep sleep, the
biggest drop on the evidence, minor-flavoured turn on mood/harm, full chorus on the tips, outro on the end card.
Writes audio/music.wav + beats.json."""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

FILM = Path(__file__).resolve().parent.parent
V = json.loads((FILM / 'voice.json').read_text())
Lt = V['lines']; at = lambda k, f=0.0: Lt[k][0] + f * (Lt[k][1] - Lt[k][0])
SR, BPM, DUR = 48000, 118.0, V['duration']
P = 60 / BPM; BAR = 4 * P; S16 = P / 4
OFF = (at('scn') - 0.1) - 3 * BAR          # downbeat of bar 3 lands on the first explainer scene
N = int(SR * DUR)
rng = np.random.default_rng(118)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.004, r=0.05):
    e = np.ones(n); ka = max(1, min(n, int(a * SR))); kr = max(1, min(n, int(r * SR)))
    e[:ka] *= np.linspace(0, 1, ka); e[-kr:] *= np.linspace(1, 0, kr); return e
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR / 2 - 100), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def saw(f, t): return 2 * ((f * t) % 1.0) - 1

class Track:
    def __init__(s): s.x = np.zeros(N + 8 * SR)
    def add(s, sig, t0, g=1.0):
        i = int(round(t0 * SR))
        if i < 0: sig = sig[-i:]; i = 0
        if i >= N or len(sig) == 0: return
        m = min(len(sig), len(s.x) - i); s.x[i:i + m] += sig[:m] * g

# ---------------------------------------------------------------- instruments
def kick(g=1.0):
    t = tt(0.32); f = 48 + 110 * np.exp(-t * 32)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + hp(noise(0.32), 3000) * np.exp(-t * 300) * 0.3
    return np.tanh(x * 1.6) * g
def clap(g=1.0):
    t = tt(0.3); e = np.exp(-t * 22)
    for d in (0.0, 0.011, 0.022): e += np.where(t >= d, np.exp(-(t - d) * 160), 0) * 0.6
    return bp(noise(0.3), 900, 5000) * e * 0.5 * g
def hat(d=0.05, g=1.0):
    t = tt(d); return hp(noise(d), 8000) * np.exp(-t * (90 if d < 0.1 else 18)) * g
def snare_roll(d):
    x = np.zeros(int(d * SR)); n = 16
    for k in range(int(d / (P / 4))):
        i = int(k * P / 4 * SR); s = clap(0.4 + 0.6 * k / max(1, d / (P / 4)))
        m = min(len(s), len(x) - i); x[i:i + m] += s[:m]
    return x
_PL = {}
def pluck(m, d=0.35, bright=4200, g=1.0):
    key = (m, round(d, 3), int(bright))
    if key in _PL: return _PL[key] * g
    t = tt(d + 0.1); f = hz(m)
    x = sum(saw(f * dt, t) for dt in (1.0, 1.006, 0.994)) / 3
    cut = 300 + bright * np.exp(-t * 14)
    y = np.zeros_like(x); a = 0.0      # time-varying one-pole lowpass
    k = 1 - np.exp(-2 * np.pi * cut / SR)
    for i in range(len(x)): a += k[i] * (x[i] - a); y[i] = a
    _PL[key] = y * np.exp(-t * 6) * env(len(t), a=0.002, r=0.08)
    return _PL[key] * g
def lead(m, d=0.25, g=1.0):
    t = tt(d + 0.25); f = hz(m)
    x = np.sin(2 * np.pi * f * t + 1.2 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 10)) + 0.3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6)
    return x * np.exp(-t * 4.5) * env(len(t), a=0.003, r=0.12) * g
def bassnote(m, d):
    t = tt(d); f = hz(m)
    x = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sin(2 * np.pi * f * t)
    return lp(x, 900) * np.exp(-t * 3) * env(len(t), a=0.004, r=0.03)
def supersaw(ms, d, cut=2400):
    t = tt(d); x = 0
    for m in ms:
        for dt in (0.991, 0.997, 1.0, 1.003, 1.009): x = x + saw(hz(m) * dt, t + rng.uniform(0, 1))
    return lp(x / (5 * len(ms)), cut) * env(len(t), a=0.05, r=0.2)
def riser(d):
    t = tt(d); x = bp(noise(d), 500, 9000) * (t / d) ** 2.5
    f = 200 + 1800 * (t / d) ** 2; x += 0.15 * np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / d) ** 2
    return x
def impact():
    t = tt(2.5); f = 35 + 60 * np.exp(-t * 8)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.8) + bp(noise(2.5), 2000, 9000) * np.exp(-t * 4) * 0.25

# ---------------------------------------------------------------- harmony
PROG = [(38, [62, 66, 69, 74]), (33, [61, 64, 69, 73]), (35, [62, 66, 71, 74]), (31, [62, 67, 71, 74])]   # D A Bm G
PROG_M = PROG[2:] + PROG[:2]                                                                                 # Bm G D A
HOOK = [[(78, 0), (81, 2), (83, 4), (81, 5), (78, 7), (76, 10), (78, 12)],       # over D
        [(76, 0), (78, 2), (81, 4), (76, 7), (73, 10), (76, 12)],                # over A
        [(74, 0), (78, 2), (83, 4), (81, 5), (78, 6), (74, 10), (78, 12)],       # over Bm
        [(74, 0), (76, 2), (78, 4), (79, 7), (81, 8), (78, 12)]]                 # over G
CHORD_RHY = [0, 3, 6, 10, 12]                                                    # 3-3-2 + push, in 16ths

# ---------------------------------------------------------------- arrangement (energy per bar)
bar_t = lambda b: OFF + b * BAR
nbars = int((DUR - OFF) / BAR) + 1
def bar_of(t): return int(round((t - OFF) / BAR))
B_DROP1, B_BREAK, B_DROP2, B_MOOD, B_TIPS, B_END = (bar_of(at(k) - 0.3) for k in ('scn', 'deep', 'proof', 'mood', 'tips', 'end'))
B_DROP1 = 3
def section(b):
    if b < B_DROP1: return 'intro'
    if b < B_BREAK: return 'a'
    if b < B_DROP2 - 1: return 'break'
    if b < B_DROP2: return 'build'
    if b < B_MOOD: return 'drop'
    if b < B_TIPS: return 'mood'
    if b < B_END: return 'drop'
    return 'outro'

kicks, perc, bass, chords, padt, leadt, fx = (Track() for _ in range(7))
pump = np.ones(N + 8 * SR)                     # side-chain gain, ducks on every kick
for b in range(-1, nbars):
    t0 = bar_t(b); sec = section(b)
    if t0 > DUR: break
    prog = PROG_M if sec == 'mood' else PROG
    root, voic = prog[b % 4]
    last_bar = t0 + BAR > DUR - 0.5
    full = sec in ('a', 'drop', 'mood')
    # drums
    if sec in ('a', 'drop', 'mood', 'outro', 'build', 'intro') and not last_bar and b >= 0:
        for q in range(4):
            if sec == 'build' and q >= 2: break
            if sec == 'intro' and q % 2: continue
            kicks.add(kick(0.9), t0 + q * P)
            i = int((t0 + q * P) * SR)
            if 0 <= i < len(pump): k = min(len(pump) - i, int(0.32 * SR)); pump[i:i + k] = np.minimum(pump[i:i + k], 0.35 + 0.65 * np.linspace(0, 1, k) ** 0.6)
    if sec not in ('build',) and not last_bar and b >= 0:
        perc.add(clap(0.8 if sec != 'intro' else 0.6), t0 + P); perc.add(clap(0.8 if sec != 'intro' else 0.6), t0 + 3 * P)
    if sec != 'intro' or b >= 1:
        for s in range(16):
            ts = t0 + s * S16 + (0.012 if s % 2 else 0)
            if s % 4 == 2: perc.add(hat(0.22, 0.32 if sec != 'break' else 0.18), ts)
            elif full or sec in ('outro', 'build'): perc.add(hat(0.05, 0.14 if s % 2 else 0.2), ts)
            elif sec in ('break', 'intro'): perc.add(hat(0.05, 0.12 if s % 2 else 0.18), ts)
    # bass: offbeat 8ths, octave bounce
    if sec in ('a', 'drop', 'mood', 'outro', 'break') and not last_bar:
        for q in range(4):
            bass.add(bassnote(root + (12 if q % 2 else 0), P * 0.45), t0 + q * P + P / 2, 0.5)
    # chords: syncopated plucks (filtered in the intro)
    br = 2000 + 700 * max(0, b) if sec == 'intro' else (3400 if sec == 'break' else 4200)
    for s in CHORD_RHY:
        for j, m in enumerate(voic): chords.add(pluck(m, 0.32, br), t0 + s * S16 + j * 0.003, 0.16 if sec != 'break' else 0.2)
    # pad
    if sec in ('a', 'drop', 'mood', 'break', 'outro'):
        padt.add(supersaw(voic[:3], BAR + 0.15, 1800 if sec != 'drop' else 2600), t0, 0.16 if sec != 'break' else 0.22)
    # lead hook: second half of each 'a' block, every drop, the tips chorus and the end
    if (sec == 'a' and (b - B_DROP1) % 8 >= 4) or sec in ('drop', 'outro') or (sec == 'break' and b % 2 == 1):
        for m, s in HOOK[b % 4]: leadt.add(lead(m, 0.22), t0 + s * S16, 0.16 if sec != 'break' else 0.1)
    if sec == 'mood':
        for m, s in HOOK[(b + 2) % 4][::2]: leadt.add(lead(m - 12, 0.3), t0 + s * S16, 0.1)

# ear candy: risers into the drops, impacts on them, a snare roll before the big one
for b in (B_DROP1, B_DROP2, B_TIPS):
    fx.add(riser(BAR * (2 if b == B_DROP1 else 1)), bar_t(b) - BAR * (2 if b == B_DROP1 else 1), 0.22)
    fx.add(impact(), bar_t(b), 0.5)
fx.add(snare_roll(BAR), bar_t(B_DROP2) - BAR, 0.35)
# the end: last chord rings out
root, voic = PROG[0]
tE = bar_t(bar_of(DUR - 1.6))
for m in voic: chords.add(pluck(m, 1.6, 3000), tE, 0.2)
padt.add(supersaw(voic[:3], DUR - tE + 0.5, 2000), tE, 0.18)
leadt.add(lead(86, 1.2), tE, 0.14)

L_ = len(kicks.x)
pmp = pump[:L_] if len(pump) >= L_ else np.pad(pump, (0, L_ - len(pump)), constant_values=1)
mix = kicks.x * 0.9 + perc.x * 0.8 + (bass.x * 0.85 + chords.x + padt.x) * pmp + leadt.x + fx.x
fade = np.ones(L_); i0 = int((DUR - 1.2) * SR); fade[i0:] = np.linspace(1, 0, L_ - i0) ** 1.5
mix = (mix * fade)[:N]
mix = np.tanh(mix * 1.3) / np.tanh(1.3)
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
d = int(0.009 * SR); right = np.concatenate([np.zeros(d), mix[:-d]])
side = hp(mix - right, 300) * 0.3                       # a little width above the bass
st = np.stack([mix + side, mix - side], 1); st /= np.max(np.abs(st)) / 0.89
(FILM / 'audio').mkdir(exist_ok=True); sf.write(FILM / 'audio' / 'music.wav', st, SR, subtype='PCM_16')
beats = [round(i * P, 4) for i in range(int(DUR / P) + 1)]   # film grid: offset 0 (hits are placed in seconds)
grid = {"bpm": BPM, "period": P, "offset": 0.0, "music_downbeat_offset": round(OFF, 4), "beats": beats, "detected": beats, "fit_inliers": len(beats), "fit_residual_ms": 0.0,
        "sections": [{"name": n, "beat": b * 4} for n, b in (('drop1', B_DROP1), ('break', B_BREAK), ('drop2', B_DROP2), ('mood', B_MOOD), ('tips', B_TIPS), ('end', B_END))],
        "source": "bespoke score.py", "downbeats": beats[::4], "bar_energy": [0.1] * (len(beats) // 4), "duration": DUR}
(FILM / 'beats.json').write_text(json.dumps(grid, indent=1))
print(f'music.wav {DUR} s; {BPM} BPM, offset {OFF:.3f}; bars drop1 {B_DROP1} break {B_BREAK} drop2 {B_DROP2} mood {B_MOOD} tips {B_TIPS} end {B_END}')
