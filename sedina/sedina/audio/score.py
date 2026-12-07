# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "soundfile"]
# ///
"""Score for «Седые волосы: правда или миф» — curious science-documentary mood. 120 BPM, 55 s.
Marimba ostinato + glassy pad (F#m -> A), light clicks/shaker. 0.7 pluck stop; 4.6 rewind; 15 objective switch;
27-33 accelerating arpeggio; 33 "МИФ" hit (A major); 35-41 groove; 41-48.5 low tension; 48.5 end swell;
54-55 same ostinato as 0-1 so 55 -> 0 loops. Writes audio/music.wav + beats.json."""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

FILM = Path(__file__).resolve().parent.parent
SR, BPM, DUR = 48000, 120.0, 55.0
P = 60 / BPM
N = int(SR * DUR)
rng = np.random.default_rng(5)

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
    def __init__(s): s.x = np.zeros(N + 4 * SR)
    def add(s, sig, at, g=1.0):
        i = int(round(at * SR))
        if i < 0: sig = sig[-i:]; i = 0
        if i >= N or len(sig) == 0: return
        m = min(len(sig), len(s.x) - i); s.x[i:i + m] += sig[:m] * g

def marimba(m, d=0.9):
    t = tt(d); f = hz(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.35 * np.sin(2 * np.pi * f * 3.99 * t) * np.exp(-t * 18) + 0.12 * np.sin(2 * np.pi * f * 9.8 * t) * np.exp(-t * 40)
    return x * env(len(t), a=0.002, r=0.05)
def glass(m, d=2.5):
    t = tt(d); f = hz(m)
    x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (1.2 + k * 0.9)) / k ** 1.3 for k in (1, 2.76, 5.4))
    return x * env(len(t), a=0.002, r=0.3)
def pad(ms, d, cut=2200):
    x = 0
    for m in ms:
        t = tt(d); f = hz(m)
        x = x + np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.2 * t)) + 0.3 * np.sin(2 * np.pi * f * 2.003 * t)
    x = lp(x / len(ms), cut)
    return x * env(int(d * SR), a=min(1.0, d / 3), r=min(1.2, d / 3))
def bass(m, d):
    t = tt(d); return np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * 2.5) * env(len(t), r=0.05)
def click(g=1.0):
    t = tt(0.03); return hp(noise(0.03), 4000) * np.exp(-t * 200) * g
def shaker():
    t = tt(0.09); return bp(noise(0.09), 5000, 12000) * np.exp(-t * 40) * 0.5
def kick(g=1.0):
    t = tt(0.35); f = 45 + 100 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8) * g
def boom():
    t = tt(2.0); f = 32 + 80 * np.exp(-t * 10)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2) + bp(noise(2.0), 2000, 8000) * np.exp(-t * 3) * 0.12
def rev_swell(d):
    return bp(noise(d), 400, 7000) * np.linspace(0, 1, int(d * SR)) ** 3

mar, padt, perc, fx = Track(), Track(), Track(), Track()
# chords: F#m - D - A - E ; myth resolves to A major
FSM = [(42, [66, 69, 73]), (38, [66, 69, 74]), (45, [69, 73, 76]), (40, [68, 71, 76])]
OST = [0, 2, 1, 2, 0, 2, 1, 2]   # index into chord tones, 8ths
def groove(t0, t1, gm=1.0, drums=True, bassline=True, pad_g=0.0):
    b = 0
    while t0 + b * P / 2 < t1 - 1e-6:
        t = t0 + b * P / 2; bar = int((t % 8) // 2) % 4; root, ch = FSM[bar]
        mar.add(marimba(ch[OST[b % 8]] + (12 if b % 8 in (3, 7) else 0)), t, 0.22 * gm)
        if b % 4 == 0 and bassline: mar.add(bass(root, 0.9), t, 0.35 * gm)
        if b % 16 == 0 and pad_g > 0: padt.add(pad(ch, 8.2), t, pad_g)
        if drums:
            perc.add(shaker(), t, 0.25)
            if b % 4 == 0: perc.add(kick(0.5), t)
            if b % 4 == 2: perc.add(click(0.5), t)
        b += 1

groove(0.0, 4.6, 1.0, drums=False)
groove(54.0, 55.0, 1.0, drums=False)            # loop tail, same bars as 0..1 (t % 8)
fx.add(np.sin(2 * np.pi * 180 * tt(0.08)) * np.exp(-tt(0.08) * 50), 0.7, 0.5)   # pluck "tk"
fx.add(rev_swell(1.6), 4.6, 0.4)
t = tt(1.5); fx.add(np.sin(2 * np.pi * np.cumsum(1400 * np.exp(-t * 2) + 200) / SR) * 0.06 * env(len(t), r=0.2), 4.7)
# inside: slide, curious
padt.add(pad([54, 61, 66, 69], 8.6), 6.6, 0.22)
for m, at in [(81, 6.6), (78, 8.6), (85, 10.6), (81, 12.6)]: mar.add(glass(m), at, 0.12)
groove(8.6, 15.0, 0.7, drums=False, bassline=True)
# x400: bulb
fx.add(rev_swell(0.5), 14.5, 0.3); mar.add(glass(88, 3.0), 15.0, 0.18)
padt.add(pad([50, 57, 62, 66], 6.0, 1800), 15.0, 0.22)
padt.add(pad([45, 52, 57, 61], 6.0, 1800), 21.0, 0.22)
for m, at in [(74, 15.5), (78, 16.5), (81, 17.5), (78, 18.5), (73, 20.5), (69, 21.5), (66, 22.5), (61, 23.5), (66, 24.5), (64, 25.5)]:
    mar.add(marimba(m, 1.2), at, 0.18)
groove(21.0, 27.0, 0.6, drums=False)
# time-lapse 27..33: accelerating arpeggio over F#m -> E
ARP = [66, 69, 73, 78, 81, 78, 73, 69]
t = 27.0; step = 0.25; k = 0
while t < 32.9:
    mar.add(marimba(ARP[k % len(ARP)], 0.5), t, 0.18); t += step; step = max(0.065, step * 0.95); k += 1
padt.add(pad([52, 59, 64, 68], 6.0, 2600), 27.0, 0.2)
fx.add(rev_swell(2.0), 31.0, 0.3)
# 33 MYTH: hit + A major
fx.add(boom(), 33.0, 0.9)
padt.add(pad([57, 64, 69, 73, 76], 2.2, 3000), 33.0, 0.3)
for m in (69, 73, 76, 81): mar.add(glass(m, 2.0), 33.0, 0.07)
# 35..41 groove
groove(35.0, 41.0, 0.9, drums=True, pad_g=0.14)
# 41..48.5 harm: low tension, then the snip resolves
padt.add(pad([42, 49, 54, 55], 4.5, 900), 41.0, 0.3)
for at in np.arange(41.0, 45.0, 0.5): mar.add(bass(42, 0.45), at, 0.25)
fx.add(rev_swell(0.8), 44.5, 0.25)
padt.add(pad([45, 52, 57, 61, 64], 3.4, 2600), 45.3, 0.24)
for m, at in [(76, 45.5), (78, 46.0), (81, 46.5), (85, 47.0), (88, 47.5)]: mar.add(marimba(m, 0.8), at, 0.16)
# 48.5..54 end card
fx.add(rev_swell(1.0), 47.5, 0.3)
padt.add(pad([45, 52, 57, 61, 64], 5.6, 2800), 48.5, 0.26)
groove(48.5, 54.0, 0.8, drums=True)
for m, at in [(81, 48.5), (85, 50.5), (88, 52.5)]: mar.add(glass(m, 2.0), at, 0.12)

mix = (mar.x + padt.x + perc.x * 0.8 + fx.x)[:N]
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
(FILM / "audio").mkdir(exist_ok=True); sf.write(FILM / "audio" / "music.wav", np.stack([mix, mix], 1), SR, subtype="PCM_16")
beats = [round(i * P, 4) for i in range(int(DUR / P) + 1)]
sec = [("hook", 0), ("rewind", 9.2), ("section", 13.2), ("bulb", 30), ("timelapse", 54), ("myth", 66), ("age", 70), ("harm", 82), ("end", 97), ("loop", 108)]
grid = {"bpm": BPM, "period": P, "offset": 0.0, "beats": beats, "detected": beats, "fit_inliers": len(beats), "fit_residual_ms": 0.0,
        "sections": [{"name": n, "beat": b} for n, b in sec], "source": "bespoke score.py", "downbeats": beats[::4],
        "bar_energy": [0.1] * (len(beats) // 4), "duration": DUR}
(FILM / "beats.json").write_text(json.dumps(grid, indent=1))
print("music.wav", DUR, "s; beats", len(beats))
