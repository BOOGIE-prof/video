# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "soundfile"]
# ///
"""Chiptune score for the solar-plexus reel. 120 BPM (beat = 0.5 s), 38 s.
Story: bright groove -> ball hits at 0.5 s -> everything muffles (no breath) -> tense inside ->
breath returns (filter opens, gasps) -> bright groove again, loopable. Writes audio/music.wav + beats.json."""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

FILM = Path(__file__).resolve().parent.parent
SR, BPM, DUR = 48000, 120.0, 38.0
P = 60 / BPM
N = int(SR * DUR)
rng = np.random.default_rng(7)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def env(n, a=0.004, r=0.05, s=1.0):
    e = np.ones(n) * s; ka = max(1, int(a * SR)); kr = max(1, min(n, int(r * SR)))
    e[:ka] *= np.linspace(0, 1, ka); e[-kr:] *= np.linspace(1, 0, kr); return e
def pulse(f, d, duty=0.25, vib=0.0):
    n = int(d * SR); t = np.arange(n) / SR; ph = np.cumsum(f * (1 + vib * np.sin(2 * np.pi * 5.5 * t)) / SR) % 1
    return np.where(ph < duty, 1.0, -1.0)
def tri(f, d):
    n = int(d * SR); ph = (np.arange(n) * f / SR) % 1; return 2 * np.abs(2 * ph - 1) - 1
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)

def kick():
    d = 0.18; n = int(d * SR); t = np.arange(n) / SR; f = 45 + 110 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18)
def snare():
    d = 0.16; t = np.arange(int(d * SR)) / SR; return hp(noise(d), 1500) * np.exp(-t * 22) * 0.8
def hat(o=False):
    d = 0.12 if o else 0.04; t = np.arange(int(d * SR)) / SR; return hp(noise(d), 7000) * np.exp(-t * (18 if o else 90)) * 0.5
def heart():
    d = 0.35; t = np.arange(int(d * SR)) / SR
    a = np.sin(2 * np.pi * 55 * t) * np.exp(-t * 22); b = np.sin(2 * np.pi * 48 * t) * np.exp(-np.maximum(0, t - 0.16) * 22) * (t > 0.16)
    return a + 0.8 * b

class Track:
    def __init__(s): s.x = np.zeros(N + SR)
    def add(s, sig, at, g=1.0):
        i = int(at * SR)
        if i >= N or i < 0: return
        s.x[i:i + len(sig)] += sig[: len(s.x) - i] * g

bright, dark, drums, fx = Track(), Track(), Track(), Track()
# chords (MIDI roots) C G Am F, bright groove notes
PROG = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [57, 60, 64]), (41, [57, 60, 65])]
MEL = [72, 76, 79, 76, 74, 79, 76, 74, 72, 76, 81, 79, 77, 76, 74, 72]
def groove(t0, t1, music, drum_on=True, lead=True):
    b = 0
    while t0 + b * P < t1 - 1e-6:
        t = t0 + b * P; bar = int((t - t0) // (4 * P)) % 4; root, ch = PROG[bar]
        for h in (0, 0.5):   # bass 8ths
            music.add(tri(hz(root if h == 0 else root + 12), P / 2 * 0.9) * env(int(P / 2 * 0.9 * SR), r=0.03), t + h * P, 0.34)
        for k, h in enumerate((0, 0.25, 0.5, 0.75)):   # arpeggio 16ths
            music.add(pulse(hz(ch[k % 3] + 12), P / 4 * 0.8, 0.125) * env(int(P / 4 * 0.8 * SR), r=0.02), t + h * P, 0.06)
        if lead and b % 2 == 0:
            m = MEL[(b // 2) % 16]; music.add(pulse(hz(m), P * 0.9, 0.25, 0.004) * env(int(P * 0.9 * SR), r=0.08), t, 0.09)
        if drum_on:
            if b % 2 == 0: drums.add(kick(), t, 0.9)
            else: drums.add(snare(), t, 0.5)
            drums.add(hat(), t + P / 2, 0.35); drums.add(hat(), t, 0.2)
        b += 1

# 0 - 0.5: bright groove already playing (starts mid-phrase); continues muffled until 3.6
groove(-1.0, 3.6, bright, True, True)
# inside: tense A minor ostinato from 4.0 to 27
TPROG = [(45, [57, 60, 64]), (41, [57, 60, 65]), (38, [57, 62, 65]), (40, [56, 59, 64])]
for b in range(int((27 - 4.0) / P)):
    t = 4.0 + b * P; bar = (b // 4) % 4; root, ch = TPROG[bar]
    g_drone = 0.22
    if b % 4 == 0: dark.add(tri(hz(root), 4 * P) * env(int(4 * P * SR), a=0.2, r=0.4), t, g_drone)
    dens = 0.25 if t < 12 else 0.125   # 8ths inside slow, 16ths in the spasm
    k = 0
    while k * dens < 1 - 1e-6:
        n = ch[(b * 4 + k) % 3] + (12 if t >= 12 else 0)
        dark.add(pulse(hz(n), P * dens * 0.8, 0.5 if t < 12 else 0.25) * env(int(P * dens * 0.8 * SR), r=0.02), t + k * dens * P, 0.05 if t < 12 else 0.055)
        k += 1
    if 12 <= t < 20 and b % 2 == 1: drums.add(hat(), t, 0.25)   # ticking
    if t >= 20:   # drums return
        if b % 2 == 0: drums.add(kick(), t, 0.4 + 0.5 * (t - 20) / 7)
        drums.add(hat(), t + P / 2, 0.15 + 0.15 * (t - 20) / 7)
# outside again: bright groove 27 -> 38 (loop point), short jingle on 35
groove(27.0, 38.5, bright, True, True)
# heartbeat: after impact through recovery, slowing in the spasm
t = 0.9
while t < 26:
    rate = 1.5 if t < 8 else (1.5 - 0.5 * min(1, (t - 8) / 8)) if t < 20 else 1.0 + 0.4 * min(1, (t - 20) / 6)
    fx.add(heart(), t, 0.9); t += 1 / rate
# breath FX: "ugh" at impact (0.55) and air expelled inside (6.0); gasps in recovery
def breath(d, lo, hi, a, r):
    n = int(d * SR); e = np.concatenate([np.linspace(0, 1, int(a * n)) ** 2, np.linspace(1, 0, n - int(a * n)) ** 1.5]); return bp(noise(d), lo, hi) * e
fx.add(breath(0.35, 300, 1400, 0.1, 0.9), 0.55, 0.7)
fx.add(breath(0.9, 400, 2500, 0.15, 0.85), 6.0, 0.5)
for g, at in [(0.35, 20.4), (0.45, 21.6), (0.55, 22.9), (0.7, 24.2), (0.8, 25.6)]:
    fx.add(breath(0.45, 600, 3500, 0.7, 0.3), at, g)
# ringing tone after the hit
d = 3.0; tt = np.arange(int(d * SR)) / SR; fx.add(np.sin(2 * np.pi * 3400 * tt) * np.exp(-tt * 1.2) * 0.05, 0.6)

# automation: bright groove muffled from 0.5 to 3.6; inside layer; brightness opens 20 -> 27
tt = np.arange(N + SR) / SR
muff = np.clip((tt - 0.5) / 0.08, 0, 1) * (tt < 3.6)
b_raw = bright.x; b_muf = lp(b_raw, 380, 4)
bright_mix = b_raw * (1 - muff) + b_muf * muff * 0.8
open_ = np.clip((tt - 20) / 7, 0, 1)
dark_mix = lp(dark.x, 900, 2) * (1 - open_) + dark.x * open_
dr = drums.x * (1 - muff * 0.85)
mix = bright_mix + dark_mix + dr * 0.8 + fx.x
mix = mix[:N]
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
st = np.stack([mix, mix], 1)
(FILM / "audio").mkdir(exist_ok=True); sf.write(FILM / "audio" / "music.wav", st, SR, subtype="PCM_16")
beats = [round(i * P, 4) for i in range(int(DUR / P) + 1)]
grid = {"bpm": BPM, "period": P, "offset": 0.0, "beats": beats, "detected": beats, "fit_inliers": len(beats), "fit_residual_ms": 0.0,
        "sections": [{"name": "hook", "beat": 0}, {"name": "inside", "beat": 8}, {"name": "spasm", "beat": 24}, {"name": "recover", "beat": 40}, {"name": "outside", "beat": 54}],
        "source": "bespoke chiptune score.py", "downbeats": beats[::4], "bar_energy": [0.1] * (len(beats) // 4), "duration": DUR}
(FILM / "beats.json").write_text(json.dumps(grid, indent=1))
print("music.wav", DUR, "s; beats", len(beats))
