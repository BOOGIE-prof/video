# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "soundfile"]
# ///
"""Score for «Правило трёх»: quiet storytelling under the author's voice. 75 BPM = the heartbeat (0.8 s).
Heartbeat through the whole film; warm pads in D major / B minor, a soft travelling pulse (ch1), glassy
suspense + gate hit (ch2), music box (ch3), building ostinato (ch4), total silence 112.6-116.2 then the first
heartbeat and a string swell (ch5), finale crescendo into the light, soft end card; 152-153 = 0-1 for the loop.
Writes audio/music.wav + beats.json."""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

FILM = Path(__file__).resolve().parent.parent
# cues are written on the v1 timeline; Track.add maps them to final time through voice.json's map
_v = json.load(open(Path(__file__).resolve().parent.parent / "voice.json")); _K = np.array(_v["map"])
def NEW(o): return float(np.interp(o, _K[:, 1], _K[:, 0])) if o <= _K[-1, 1] else float(_K[-1, 0] + o - _K[-1, 1])
SR, BPM, DUR = 48000, 75.0, float(_v["duration"])
P = 60 / BPM; N = int(SR * DUR); rng = np.random.default_rng(3)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.004, r=0.05):
    e = np.ones(n); ka = max(1, min(n, int(a * SR))); kr = max(1, min(n, int(r * SR)))
    e[:ka] *= np.linspace(0, 1, ka); e[-kr:] *= np.linspace(1, 0, kr); return e
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
class Track:
    def __init__(s): s.x = np.zeros(N + 8 * SR)
    def add(s, sig, at, g=1.0, raw=False):
        i = int(round((at if raw else NEW(at)) * SR))
        if i < 0: sig = sig[-i:]; i = 0
        if i >= N or not len(sig): return
        m = min(len(sig), len(s.x) - i); s.x[i:i + m] += sig[:m] * g
def pad(ms, d, cut=1800, a=None, r=None):
    t = tt(d); x = 0
    for m in ms:
        f = hz(m); x = x + np.sin(2 * np.pi * f * t + 0.4 * np.sin(2 * np.pi * 0.13 * t)) + 0.4 * np.sin(2 * np.pi * f * 1.002 * t) + 0.15 * np.sin(2 * np.pi * f * 2.001 * t)
    return lp(x / len(ms), cut) * env(len(t), a=a or min(2.5, d / 3), r=r or min(2.5, d / 3))
def heart(g=1.0):
    def thump(f0, d=0.18):
        t = tt(d); f = f0 + 40 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22)
    x = np.zeros(int(0.5 * SR)); a = thump(55); b = thump(48) * 0.7
    x[:len(a)] += a; i = int(0.22 * SR); x[i:i + len(b)] += b; return lp(x, 200) * g
def pluck(m, d=1.6, bright=1.0):
    t = tt(d); f = hz(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + 0.3 * bright * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 6) + 0.12 * bright * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 9)
    return x * env(len(t), a=0.003, r=0.1)
def musicbox(m, d=1.5):
    t = tt(d); f = hz(m); return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 8)) * np.exp(-t * 2.6) * env(len(t), a=0.002, r=0.1)
def swell(d): return bp(noise(d), 300, 6000) * np.linspace(0, 1, int(d * SR)) ** 3
def boom():
    t = tt(3.0); f = 30 + 70 * np.exp(-t * 8)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6) + bp(noise(3.0), 1500, 7000) * np.exp(-t * 2.5) * 0.15

padT, mel, hb, fx = Track(), Track(), Track(), Track()
D, Bm, G, A, Em = [50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61], [40, 47, 52, 55]
# heartbeat everywhere except the silence before the first beat (112.6..116.2)
h0, s0, s1 = NEW(116.2), NEW(112.4), NEW(116.2)
t = h0 % P
while t < DUR - 0.01:
    if not (s0 <= t < s1 - 0.01): hb.add(heart(0.55 if t < s1 else 0.6), t, raw=True)
    t += P
# hook: low drone
padT.add(pad([38, 45, 50], 15.5, 700), 0.0, 0.32)
mel.add(pluck(69, 3, 0.6), 13.2, 0.18); mel.add(pluck(74, 3, 0.6), 13.2, 0.12)
# ch1 travel: Bm-G-D-A pads + soft pulse in 8ths
prog1 = [Bm, G, D, A]
for k, at in enumerate(np.arange(15.0, 40.6, 6.4)): padT.add(pad(prog1[k % 4], 6.8, 1600), at, 0.24)
t = 16.6; k = 0
while t < 40.0:
    ch = prog1[int((t - 15) // 6.4) % 4]; mel.add(pluck(ch[(k % 3) + 1] + 12, 0.9, 0.5), t, 0.07 if k % 2 else 0.1); t += P / 2; k += 1
fx.add(swell(1.2), 13.8, 0.25); fx.add(swell(1.2), 39.4, 0.25)
# ch2 fortress: suspense on Em/Bm, glass shimmers, gate impact at 57.3, warm D at 62.2
padT.add(pad([40, 47, 52, 59], 12.0, 1400), 40.6, 0.24); padT.add(pad([47, 54, 59, 66], 4.8, 1600), 52.4, 0.24)
for m, at in [(83, 43.1), (86, 47.4), (88, 49.7), (90, 51.1), (91, 52.2)]: mel.add(musicbox(m, 2.5), at, 0.06)
fx.add(swell(2.2), 55.1, 0.35); fx.add(boom(), 57.3, 0.8)
padT.add(pad(D + [69, 74], 8.0, 2600), 61.2, 0.28)
for m, at in [(74, 62.4), (78, 62.9), (81, 63.4), (86, 63.9)]: mel.add(pluck(m, 2, 0.8), at, 0.1)
# ch3 home: music box over G-D-A-Bm
prog3 = [G, D, A, Bm]
for k, at in enumerate(np.arange(65.5, 87.5, 5.6)): padT.add(pad(prog3[k % 4], 6.0, 1500), at, 0.22)
MB = [74, 78, 81, 78, 76, 74, 73, 76]
t = 66.4; k = 0
while t < 87.0: mel.add(musicbox(MB[k % 8] + 12), t, 0.05); t += P; k += 1
# ch4 build: ostinato in 8ths, rising brightness
prog4 = [D, A, Bm, G]
for k, at in enumerate(np.arange(87.5, 112.6, 6.4)): padT.add(pad(prog4[k % 4], 6.8, 1600 + 150 * k), at, 0.22 + 0.01 * k)
t = 88.3; k = 0
while t < 112.2:
    ch = prog4[int((t - 87.5) // 6.4) % 4]; mel.add(pluck(ch[(k % 4)] + 24, 0.7, 0.4 + 0.5 * (t - 88) / 24), t, 0.06 + 0.03 * (t - 88) / 24); t += P / 2; k += 1
fx.add(swell(1.4), 111.2, 0.25)
# ch5: silence, first beat = big thump, then swell
fx.add(heart(1.6), 116.2); fx.add(boom() * 0.4, 116.2)
padT.add(pad([50, 57, 62, 66, 69], 10.0, 2200, a=3.0), 116.6, 0.28)
for m, at in [(81, 120.6), (83, 122.5), (86, 123.7)]: mel.add(pluck(m, 2.2, 0.8), at, 0.1)
# finale: crescendo into the light, title hit, warm resolution, end card, loop tail = hook drone
for k, (ch, at) in enumerate([(G, 125.7), (D, 130.5), (A, 134.0), (Bm, 137.2), (G, 139.4), (D, 143.0)]):
    padT.add(pad(ch + [ch[1] + 12], 4.8 if k < 5 else 4.4, 2000 + 300 * k), at, 0.25 + 0.03 * k)
fx.add(swell(2.4), 137.0, 0.3); fx.add(boom() * 0.5, 139.4)
for m, at in [(74, 139.4), (78, 139.9), (81, 140.4), (86, 140.9), (90, 141.4)]: mel.add(pluck(m, 2.4, 0.9), at, 0.12)
padT.add(pad([38, 45, 50, 57], 6.5, 1200), 146.8, 0.26)
for m, at in [(74, 147.2), (78, 148.0), (81, 148.8)]: mel.add(musicbox(m + 12, 2.0), at, 0.06)
padT.add(pad([38, 45, 50], 2.5, 700, a=1.2, r=0.4), 150.6, 0.3)
mix = (padT.x + mel.x + hb.x + fx.x)[:N]
mix = np.tanh(mix * 1.2) / np.tanh(1.2); mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
sf.write(FILM / "audio" / "music.wav", np.stack([mix, mix], 1), SR, subtype="PCM_16")
beats = [round(i * P, 4) for i in range(int(DUR / P) + 1)]
sec = [("hook", 0), ("road", 15.0), ("fortress", 40.6), ("home", 65.5), ("build", 87.5), ("heart", 112.6), ("final", 125.7), ("end", 147.0)]
grid = {"bpm": BPM, "period": P, "offset": 0.0, "beats": beats, "detected": beats, "fit_inliers": len(beats), "fit_residual_ms": 0.0,
        "sections": [{"name": n, "beat": round(NEW(b) / P, 2)} for n, b in sec], "source": "bespoke score.py", "downbeats": beats[::4],
        "bar_energy": [0.1] * (len(beats) // 4), "duration": DUR}
(FILM / "beats.json").write_text(json.dumps(grid, indent=1))
print("music.wav", DUR, "s; beats", len(beats))
