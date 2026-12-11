# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "soundfile"]
# ///
"""Builds the voice-over from the author's recordings (src/clip1..6.mov, release v11): keeps the script lines,
drops "Всем привет", "И такой момент", "Нужно запомнить этот момент" and filler "таким образом", tightens pauses,
speeds speech x1.06 (pitch kept, ffmpeg atempo). Writes audio/vo.wav and voice.json (word timings in film time)."""
import json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

FILM = Path(__file__).resolve().parent.parent; SRC = FILM.parent / "src"
SR, TEMPO = 48000, 1.06
words = json.load(open(SRC / "words.json"))
# (chapter, clip, start, end); gap before each segment in output seconds (after tempo)
SEG = [
    ("hook", 1, 2.00, 10.80, 1.6), ("hook", 1, 12.72, 16.10, 0.45),
    ("ch1", 2, 0.12, 25.00, 1.9),
    ("ch2", 3, 0.02, 18.85, 1.9), ("ch2", 3, 20.38, 25.55, 0.4),
    ("ch3", 4, 0.00, 3.48, 1.9), ("ch3", 4, 4.92, 22.36, 0.35),
    ("ch4", 4, 23.44, 24.85, 1.9), ("ch4", 5, 0.00, 22.75, 0.4),
    ("ch5", 6, 0.08, 12.30, 1.9),
    ("fin", 6, 12.85, 17.18, 1.6), ("fin", 6, 17.92, 31.05, 0.35),
]
def load(i):
    p = FILM / "audio" / f"_c{i}.wav"
    if not p.exists():
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(SRC / f"clip{i}.mov"), "-ac", "1", "-ar", str(SR), str(p)], check=True)
    return sf.read(p)[0]
clips = {i: load(i) for i in range(1, 7)}
parts, out_words, chapters, t = [], [], {}, 0.0
for ch, c, a, b, gap in SEG:
    t += gap * TEMPO   # gaps are measured after tempo; pre-tempo timeline here
    x = clips[c][int(a * SR):int(b * SR)].copy()
    f = int(0.02 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    parts.append((t, x)); chapters.setdefault(ch, t)
    for w in words[str(c)]:
        if w[0] >= a - 0.05 and w[1] <= b + 0.1: out_words.append([t + w[0] - a, t + w[1] - a, w[2], ch])
    t += (b - a)
y = np.zeros(int((t + 0.5) * SR))
for t0, x in parts: i = int(t0 * SR); y[i:i + len(x)] += x
y = sosfilt(butter(2, 80, 'high', fs=SR, output='sos'), y)
tmp = FILM / "audio" / "_vo_raw.wav"; sf.write(tmp, y, SR)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(tmp), "-af", f"atempo={TEMPO},afftdn=nf=-30,acompressor=threshold=-22dB:ratio=3:attack=5:release=120,loudnorm=I=-16:TP=-2",
                "-ar", str(SR), "-ac", "2", str(FILM / "audio" / "vo.wav")], check=True)
k = 1 / TEMPO
fix = {"Эйцеклетка.": "Яйцеклетка.", "эндометрии,": "эндометрий,", "миометрии": "миометрий", "периметрии.": "периметрий.", "семья.": "семя.", "детидуальная,": "децидуальная,", "умеет": "умея", "нанесли": "несли", "ресничке": "реснички"}
W = [[round(a * k, 3), round(b * k, 3), fix.get(s, s), ch] for a, b, s, ch in out_words]
json.dump({"duration": round(t * k, 3), "chapters": {c: round(v * k, 3) for c, v in chapters.items()}, "words": W},
          open(FILM / "voice.json", "w"), ensure_ascii=False, indent=0)
print("voice", round(t * k, 2), "s", {c: round(v * k, 2) for c, v in chapters.items()})
