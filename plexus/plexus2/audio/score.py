# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "soundfile"]
# ///
"""Dark-cinematic score for plexus2 (solar plexus reel). 120 BPM (beat = 0.5 s), 40 s, D minor.
0-4.5 tense pulse + riser -> 4.5 IMPACT (boom, everything muffles, ear ring) -> 6.8 rewind ->
8.3-23 dark drone, slow heartbeat, spasm tremolo -> 23-27.5 time-lapse arpeggio accelerates, opens to F major ->
27.5-34.5 warm pad + piano -> 34.5 end-card swell -> 39-40 pulse again (loops into 0).
Writes audio/music.wav + beats.json."""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

FILM = Path(__file__).resolve().parent.parent
SR, BPM, DUR = 48000, 120.0, 40.0
P = 60 / BPM
N = int(SR * DUR)
rng = np.random.default_rng(11)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def env(n, a=0.004, r=0.05):
    e = np.ones(n); ka = max(1, min(n, int(a * SR))); kr = max(1, min(n, int(r * SR)))
    e[:ka] *= np.linspace(0, 1, ka); e[-kr:] *= np.linspace(1, 0, kr); return e
def tt(d): return np.arange(int(d * SR)) / SR
def saw(f, d, det=0.0):
    t = tt(d); x = np.zeros_like(t)
    for k in (-1, 0, 1):
        ph = (t * f * (1 + k * det) + rng.uniform()) % 1; x += 2 * ph - 1
    return x / 3
def sine(f, d): return np.sin(2 * np.pi * f * tt(d))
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

pulse_t, drone, keys, perc, fx = Track(), Track(), Track(), Track(), Track()

# ---- instruments
def pluck_bass(m, d):   # dark synth bass 8th
    x = lp(saw(hz(m), d, 0.004), 900, 2)
    return x * np.exp(-tt(d) * 5) * env(len(x), r=0.03)
def pad(ms, d, cut=1400, det=0.006):
    x = sum(saw(hz(m), d, det) for m in ms) / len(ms)
    return lp(x, cut, 2) * env(int(d * SR), a=min(1.2, d / 3), r=min(1.5, d / 3))
def piano(m, d=2.5):
    t = tt(d); f = hz(m)
    x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (1.6 + k * 1.3)) / k for k in (1, 2, 3, 4))
    return x * env(len(t), a=0.002, r=0.3)
def kick(g=1.0):
    t = tt(0.5); f = 38 + 120 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6) * g
def heart():
    t = tt(0.45)
    a = np.sin(2 * np.pi * 52 * t) * np.exp(-t * 20)
    b = np.sin(2 * np.pi * 46 * t) * np.exp(-np.maximum(0, t - 0.17) * 20) * (t > 0.17)
    return lp(a + 0.75 * b, 160)
def boom():
    t = tt(3.0); f = 28 + 90 * np.exp(-t * 9)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.3)
    crack = hp(noise(3.0), 900) * np.exp(-t * 18) * 0.5
    wash = bp(noise(3.0), 2000, 9000) * np.exp(-t * 2.2) * 0.12
    return sub + crack + wash
def riser(d):
    t = tt(d); x = bp(noise(d), 800, 6000) * (t / d) ** 2.5
    tone = np.sin(2 * np.pi * np.cumsum(200 + 1600 * (t / d) ** 2) / SR) * (t / d) ** 3 * 0.25
    return x * 0.6 + tone
def reverse_swell(d):
    x = bp(noise(d), 300, 7000) * np.linspace(0, 1, int(d * SR)) ** 3
    return x
def breath(d, lo, hi, a=0.2, g=1.0):
    n = int(d * SR); ka = max(1, int(a * n))
    e = np.concatenate([np.linspace(0, 1, ka) ** 2, np.linspace(1, 0, n - ka) ** 1.5])
    return bp(noise(d), lo, hi) * e * g

# ---- 0..4.5 tense pulse (also -1..0 for the loop tail at 39..40)
DM = [(38, 50), (38, 50), (34, 46), (36, 48)]   # D D Bb C (bass, octave)
def ostinato(t0, t1, g=1.0):
    b = 0
    while t0 + b * P / 2 < t1 - 1e-6:
        t = t0 + b * P / 2; bar = int(((t % 8) // 2)) % 4; lo, hi = DM[bar]
        pulse_t.add(pluck_bass(lo if b % 2 == 0 else hi, P / 2 * 0.95), t, 0.55 * g)
        b += 1
ostinato(0.0, 4.5)
ostinato(39.0, 40.0)      # the same bars as 0..1 (t % 8 keeps the pattern), so 40 -> 0 is seamless
for t in np.arange(0, 4.5, 1.0): perc.add(kick(0.7), t)
for t in (39.0,): perc.add(kick(0.7), t)
drone.add(pad([50, 57, 62], 5.0, 900), -0.5, 0.18)
drone.add(pad([50, 57, 62], 1.5, 900), 38.9, 0.18)
fx.add(riser(2.2), 4.5 - 2.2, 0.45)
# the kick on the ball at 0.35 s, and its whoosh is handled by sfx.mjs

# ---- 4.5 impact
fx.add(boom(), 4.5, 1.0)
fx.add(breath(0.4, 300, 1500, 0.08, 0.9), 4.55)          # "ugh"
t = tt(3.2); fx.add(np.sin(2 * np.pi * 3700 * t) * np.exp(-t * 0.9) * 0.045, 4.6)   # ear ring
drone.add(pad([38, 50, 53], 2.4, 500), 4.5, 0.32)       # low muffled chord
# rewind 6.8..8.3: reverse swell + falling tape tone
fx.add(reverse_swell(1.5), 6.8, 0.5)
t = tt(1.4); fx.add(np.sin(2 * np.pi * np.cumsum(900 * np.exp(-t * 2.2) + 60) / SR) * 0.08 * env(len(t), r=0.2), 6.85)

# ---- 8.3..23 dark interior
CH = [([38, 50, 57, 62, 65], 4.0), ([34, 46, 53, 58, 62], 4.0), ([31, 43, 55, 58, 62], 4.0), ([33, 45, 52, 57, 61], 3.0)]
t0 = 8.3
for ms, d in CH + CH[:1]:
    if t0 >= 23: break
    drone.add(pad(ms, min(d + 1.2, 23.2 - t0), 1100), t0, 0.36); t0 += d
for k, (m, at) in enumerate([(74, 8.5), (77, 10.5), (76, 12.5), (69, 14.5), (74, 16.5), (70, 18.5)]):
    keys.add(piano(m, 3.0), at, 0.12)
# heartbeat: fast after the hit, slowing inside, speeding up when breath returns
t = 4.9
while t < 27.5:
    rate = 2.0 if t < 8 else (2.0 - 0.8 * min(1, (t - 8) / 8)) if t < 22 else 1.2 + 0.4 * min(1, (t - 22) / 5)
    perc.add(heart(), t, 0.95); t += 1 / rate
# air expelled inside 11.2
fx.add(breath(1.1, 400, 2600, 0.12, 0.55), 11.1)
# spasm 18..23: tremolo cluster
d = 5.0; t = tt(d)
clus = sum(saw(hz(m), d, 0.01) for m in (62, 63, 65, 68)) / 4
trem = 0.5 + 0.5 * np.sin(2 * np.pi * 9 * t)
drone.add(lp(clus, 1800) * trem * env(len(t), a=1.0, r=0.6), 18.0, 0.16)
# ---- 23..27.5 time-lapse: accelerating arpeggio, opening to F major at 26
ARP = [62, 65, 69, 72, 74, 77]
t = 23.0; step = 0.25; k = 0
while t < 27.4:
    keys.add(piano(ARP[k % len(ARP)] + (0 if t < 26 else 3) - (0 if t < 26 else 0), 0.8), t, 0.09)
    t += step; step = max(0.07, step * 0.93); k += 1
fx.add(riser(3.0), 26.0 - 3.0, 0.3)
drone.add(pad([41, 53, 57, 60, 65], 2.4, 2400), 26.0, 0.32)
for g, at in [(0.35, 24.1), (0.5, 25.0), (0.7, 25.9), (0.9, 26.7)]:
    fx.add(breath(0.6, 500, 3500, 0.7, g * 0.7), at)

# ---- 27.5..39 warm outside: F - C - Dm - Bb, piano melody, soft kick
WARM = [[41, 53, 60, 65, 69], [36, 48, 55, 64, 67], [38, 50, 57, 62, 65], [34, 46, 53, 62, 65]]
for i, ms in enumerate(WARM * 2):
    at = 27.5 + i * 2.0
    if at >= 39: break
    drone.add(pad(ms, 2.6 if at + 2.6 < 39.2 else 39.2 - at, 2600, 0.004), at, 0.3)
MEL = [(77, 28.0), (76, 29.0), (74, 29.5), (72, 30.0), (74, 31.0), (69, 32.0), (72, 33.0), (74, 33.5),
       (77, 34.5), (81, 35.5), (79, 36.5), (77, 37.0), (74, 37.5), (74, 38.0)]
for m, at in MEL: keys.add(piano(m, 2.0), at, 0.14)
for t in np.arange(28.0, 39.0, 1.0): perc.add(kick(0.45 if t < 34.5 else 0.6), t)
fx.add(reverse_swell(1.2), 34.5 - 1.2, 0.35)

# ---- automation
T = np.arange(len(pulse_t.x)) / SR
muff = np.clip((T - 4.5) / 0.05, 0, 1) * (T < 8.3)
pul = pulse_t.x * (1 - muff) + lp(pulse_t.x, 300, 4) * muff * 0.6
mix = pul + drone.x * 0.9 + keys.x + perc.x * 0.8 + fx.x
mix = mix[:N]
# ---- the struggle (inserted after the hit): 6.8 -> 9.8 in the film, everything after moves by INS
CUT, INS = 6.8, 3.0
n_ins = int(INS * SR)
ins = Track(); ins.x = np.zeros(n_ins + 2 * SR)
ins.add(pad([38, 50, 53], INS + 0.3, 420), 0.0, 0.34)                 # the muffled chord holds
t = tt(INS); ins.add(np.sin(2 * np.pi * 3700 * t) * 0.02 * np.exp(-t * 0.6), 0.0)   # ear ring fading
for k in range(6): ins.add(heart(), 0.15 + k / 1.8, 1.25)              # heartbeat, loud and close
def gasp(d=0.45):   # an inhale that chokes: rising breathy noise cut off by a glottal stop
    n = int(d * SR); e = np.linspace(0, 1, n) ** 1.6; e[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))
    return bp(noise(d), 500, 3200) * e
for a in (0.1, 1.3):                                                  # attempts at 6.9 and 8.1
    ins.add(gasp(0.6), a + 0.1, 0.55)
    t = tt(0.12); ins.add(np.sin(2 * np.pi * 110 * t) * np.exp(-t * 40), a + 0.72, 0.5)   # the stop
t = tt(1.0); ins.add(np.sin(2 * np.pi * np.cumsum(70 + 30 * t) / SR) * np.exp(-t * 2) * 0.4, 2.2)   # low swell into "why"
i0 = int(CUT * SR); xf = int(0.04 * SR)
head, tail = mix[:i0].copy(), mix[i0:].copy()
mid = ins.x[:n_ins].copy()
mid[:xf] *= np.linspace(0, 1, xf); head[-xf:] *= np.linspace(1, 0.3, xf); mid[:xf] += 0  # soft join
fadein = np.ones(len(tail)); fadein[:xf] = np.linspace(0, 1, xf); tail *= fadein
mix = np.concatenate([head, mid, tail])
DUR = DUR + INS
# soft saturation, normalise
mix = np.tanh(mix * 1.2) / np.tanh(1.2)
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
st = np.stack([mix, mix], 1)
(FILM / "audio").mkdir(exist_ok=True); sf.write(FILM / "audio" / "music.wav", st, SR, subtype="PCM_16")
beats = [round(i * P, 4) for i in range(int(DUR / P) + 1)]
sec = [("hook", 0), ("impact", 9), ("struggle", 13.6), ("rewind", 19.6), ("organs", 22.6), ("plexus", 33), ("spasm", 42), ("timelapse", 52), ("outside", 61), ("end", 75), ("loop", 84)]
grid = {"bpm": BPM, "period": P, "offset": 0.0, "beats": beats, "detected": beats, "fit_inliers": len(beats), "fit_residual_ms": 0.0,
        "sections": [{"name": n, "beat": b} for n, b in sec],
        "source": "bespoke dark-cinematic score.py", "downbeats": beats[::4], "bar_energy": [0.1] * (len(beats) // 4), "duration": DUR}
(FILM / "beats.json").write_text(json.dumps(grid, indent=1))
print("music.wav", DUR, "s; beats", len(beats))
