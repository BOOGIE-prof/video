# /// script
# dependencies = ["numpy", "soundfile"]
# ///
"""Voice track = the six clips' own audio, whole, each placed exactly under its picture (source audio
start offset kept), one static gain per clip to even the clips; nothing else. Writes troika/audio/vo.wav."""
import subprocess, numpy as np, soundfile as sf
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; SR = 48000
FR = [1080, 1496, 1532, 1482, 1376, 1862]            # frames of out/base/p1..6.mov at 60 fps
GAIN = [-0.9, -0.7, -0.5, -0.1, 0.0, 1.0]           # dB: clips measured -14.6 -14.8 -15.0 -15.4 -15.5 -16.5 LUFS
out = []
for i in range(6):
    src = ROOT / "src" / f"clip{i + 1}.mov"
    st = float(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=start_time", "-of", "csv=p=0", str(src)], capture_output=True, text=True).stdout)
    tmp = ROOT / "out" / "base" / f"a{i + 1}.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-vn", "-ac", "1", "-ar", str(SR), str(tmp)], check=True)
    x, _ = sf.read(tmp); x = x * 10 ** (GAIN[i] / 20)
    n = round(FR[i] / 60 * SR); y = np.zeros(n); o = round(st * SR)
    m = min(len(x), n - o); y[o:o + m] = x[:m]
    f = int(0.008 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)   # click-free joins
    out.append(y); print(i + 1, "offset", round(st, 3), "len", round(n / SR, 3), "src", round(len(x) / SR, 3))
v = np.concatenate(out)
sf.write(ROOT / "troika" / "audio" / "vo.wav", np.stack([v, v], 1), SR, subtype="PCM_24")
print("vo.wav", round(len(v) / SR, 3), "s")
