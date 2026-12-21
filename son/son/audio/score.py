# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "soundfile"]
# ///
"""Score for «Засыпай с 22 до 23» — night lo-fi lullaby; the film is text-only, so the music leads. 72 BPM.
Soft electric-piano chords (Dmaj9 - Bm9 - Gmaj9 - A6/9), warm sub, brushed hats + soft kick that
come and go by section, music-box melody on the hook and the end. Section times follow voice.json.
Writes audio/music.wav + beats.json."""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

FILM = Path(__file__).resolve().parent.parent
V = json.loads((FILM / 'voice.json').read_text())
Lt = V['lines']; at = lambda k, f=0.0: Lt[k][0] + f * (Lt[k][1] - Lt[k][0])
SR, BPM, DUR = 48000, 72.0, V['duration']
P = 60 / BPM; BAR = 4 * P
N = int(SR * DUR)
rng = np.random.default_rng(22)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.004, r=0.05):
    e = np.ones(n); ka = max(1, min(n, int(a * SR))); kr = max(1, min(n, int(r * SR)))
    e[:ka] *= np.linspace(0, 1, ka); e[-kr:] *= np.linspace(1, 0, kr); return e
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)

class Track:
    def __init__(s): s.x = np.zeros(N + 6 * SR)
    def add(s, sig, t0, g=1.0):
        i = int(round(t0 * SR))
        if i < 0: sig = sig[-i:]; i = 0
        if i >= N or len(sig) == 0: return
        m = min(len(sig), len(s.x) - i); s.x[i:i + m] += sig[:m] * g

def epiano(m, d):   # FM-ish electric piano with tremolo
    t = tt(d + 1.2); f = hz(m)
    mod = np.sin(2 * np.pi * f * t) * 1.6 * np.exp(-t * 3)
    x = np.sin(2 * np.pi * f * t + mod) * np.exp(-t * 0.9) + 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3)
    x *= 1 + 0.12 * np.sin(2 * np.pi * 4.5 * t)
    e = np.ones(len(t)); k = int(d * SR); e[k:] = np.linspace(1, 0, len(t) - k)
    return lp(x * e * env(len(t), a=0.006, r=0.05), 3500)
def musicbox(m, d=2.2):
    t = tt(d); f = hz(m)
    x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2 + k * 1.5)) / k ** 1.5 for k in (1, 3.0, 5.2, 8.1))
    return x * env(len(t), a=0.002, r=0.4)
def pad(ms, d, cut=1600):
    x = 0; t = tt(d)
    for m in ms: x = x + np.sin(2 * np.pi * hz(m) * t + 0.4 * np.sin(2 * np.pi * 0.15 * t)) + 0.2 * np.sin(2 * np.pi * hz(m) * 2.004 * t)
    x = lp(x / len(ms), cut); return x * env(len(t), a=min(2.0, d / 3), r=min(2.0, d / 3))
def sub(m, d):
    t = tt(d); return np.sin(2 * np.pi * hz(m) * t) * env(len(t), a=0.02, r=0.3)
def kick(g=1.0):
    t = tt(0.4); f = 42 + 70 * np.exp(-t * 28); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * g
def hat(g=1.0):
    t = tt(0.12); return bp(noise(0.12), 6000, 14000) * np.exp(-t * 35) * g
def brush(g=1.0):
    t = tt(0.25); return bp(noise(0.25), 1500, 6000) * np.exp(-t * 12) * g
def vinyl(d):
    x = lp(noise(d), 3000) * 0.015
    for c in rng.uniform(0, d, int(d * 1.5)): i = int(c * SR); x[i:i + 40] += rng.uniform(-0.25, 0.25) * np.exp(-np.arange(min(40, len(x) - i)) / 6)
    return x
def swell(d): return bp(noise(d), 300, 5000) * np.linspace(0, 1, int(d * SR)) ** 3

keys, padt, bass, drums, fx, box = Track(), Track(), Track(), Track(), Track(), Track()
# chords (root, voicing): Dmaj9 Bm9 Gmaj9 A6/9
CH = [(38, [57, 61, 64, 66, 69]), (35, [57, 62, 64, 66, 69]), (31, [59, 62, 66, 69, 71]), (33, [57, 61, 64, 66, 71])]
MINOR = [(35, [57, 62, 64, 66, 69]), (31, [59, 62, 66, 69, 71]), (28, [55, 59, 62, 66, 67]), (33, [57, 60, 64, 67, 69])]   # mood/harm: Bm9 Gmaj9 Em9 Am7

# sections: (start, end, chord set, drums level, keys level)
SEC = [
    (0.0, at('scn') - 0.1, CH, 0.3, 0.85),
    (at('scn') - 0.1, at('curve') - 0.2, CH, 0.55, 0.8),
    (at('curve') - 0.2, at('light') - 0.3, CH, 0.45, 0.85),
    (at('light') - 0.3, at('deep') - 0.3, CH, 0.75, 0.8),
    (at('deep') - 0.3, at('proof') - 0.3, CH, 0.5, 0.8),
    (at('proof') - 0.3, at('mood') - 0.3, CH, 0.9, 0.8),
    (at('mood') - 0.3, at('tips') - 0.3, MINOR, 0.75, 0.8),
    (at('tips') - 0.3, at('end') - 0.25, CH, 0.9, 0.85),
    (at('end') - 0.25, DUR, CH, 0.35, 0.9),
]
t = 0.0; bar = 0
while t < DUR - 0.5:
    sec = next(s for s in SEC if s[0] <= t + 1e-6 < s[1]) if t < SEC[-1][1] else SEC[-1]
    chs, dl, kl = sec[2], sec[3], sec[4]
    root, voic = chs[bar % 4]
    keys.add(epiano(voic[0], BAR * 0.9), t, 0.10 * kl)
    for j, m in enumerate(voic[1:]): keys.add(epiano(m, BAR * 0.9), t + 0.012 * (j + 1), 0.085 * kl)
    keys.add(epiano(voic[2] + 12, P * 0.8), t + 2.5 * P, 0.05 * kl)       # soft off-beat answer
    bass.add(sub(root, BAR * 0.95), t, 0.32)
    if dl > 0:
        for b in range(8):
            tb = t + b * P / 2 + (0.035 if b % 2 else 0)               # swing
            drums.add(hat(0.18 if b % 2 else 0.24), tb, dl)
        drums.add(kick(0.7), t, dl); drums.add(kick(0.45), t + 2.5 * P, dl)
        drums.add(brush(0.35), t + P, dl); drums.add(brush(0.35), t + 3 * P, dl)
    t += BAR; bar += 1
padt.add(pad([57, 62, 66, 69], 12.0), 0.0, 0.10)
padt.add(pad([55, 62, 66, 71], at('end') - at('tips') + 12), at('tips'), 0.08)
fx.add(vinyl(DUR), 0, 1.0)
# music box: lullaby motif on the hook, again on the end card
MOT = [(78, 0), (76, 0.5), (74, 1.0), (76, 1.5), (69, 2.0), (71, 3.0), (73, 3.5), (74, 4.0), (78, 5.0), (81, 6.0), (78, 7.0)]
for m, b in MOT: box.add(musicbox(m), 0.4 + b * P, 0.11)
for m, b in MOT: box.add(musicbox(m), at('end') + b * P, 0.12)
box.add(musicbox(86, 3.0), at('curve', 0.75), 0.08); box.add(musicbox(81, 3.0), at('gate', 0.45), 0.07)
# the lullaby answers at each new section (the film has no voice, so the melody carries it)
ANS = [(81, 0), (78, 0.5), (76, 1.0), (78, 1.5), (74, 2.5)]
for t0 in (at('scn'), at('curve'), at('deep'), at('proof'), at('tips')):
    for m, b in ANS: box.add(musicbox(m), t0 + b * P, 0.08)
for t0 in (at('scn') - 0.1, at('curve') - 0.2, at('deep') - 0.3, at('proof') - 0.3, at('mood') - 0.3, at('tips') - 0.3):
    fx.add(swell(1.2), t0 - 1.2, 0.05)
end_fade = np.ones(len(keys.x)); i0 = int((DUR - 2.5) * SR); end_fade[i0:] = np.linspace(1, 0, len(end_fade) - i0) ** 1.5
mix = (keys.x + padt.x + bass.x + drums.x * 0.9 + fx.x + box.x) * end_fade
mix = lp(mix, 9000)[:N]
mix = np.tanh(mix * 1.2) / np.tanh(1.2)
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
L_ = mix; R_ = np.concatenate([np.zeros(int(0.011 * SR)), mix[:-int(0.011 * SR)]]) * 0.98   # tiny width
(FILM / 'audio').mkdir(exist_ok=True); sf.write(FILM / 'audio' / 'music.wav', np.stack([L_, 0.5 * (L_ + R_)], 1), SR, subtype='PCM_16')
beats = [round(i * P, 4) for i in range(int(DUR / P) + 1)]
grid = {"bpm": BPM, "period": P, "offset": 0.0, "beats": beats, "detected": beats, "fit_inliers": len(beats), "fit_residual_ms": 0.0,
        "sections": [{"name": f"s{i}", "beat": round(s[0] / P, 2)} for i, s in enumerate(SEC)], "source": "bespoke score.py", "downbeats": beats[::4],
        "bar_energy": [0.1] * (len(beats) // 4), "duration": DUR}
(FILM / 'beats.json').write_text(json.dumps(grid, indent=1))
print('music.wav', DUR, 's; beats', len(beats))
