#!/usr/bin/env bash
# Final picture: the animation (out/troika/video_anim.mp4) with the author's face at the start of each of her
# clips (troika/voice.json "faces"), cross-faded in/out (0.3 s); face shots carry nick pill, chapter title and
# karaoke subtitles (tools/faces.py). Writes out/troika/video_9x16.mp4.
set -euo pipefail
cd "$(dirname "$0")/.."
K=$(python3 - <<'PY'
import json
f = json.load(open('troika/voice.json'))['faces']
terms = [f"clip((T-{a - 1 if a == 0 else a})/0.3,0,1)*clip(({b}+0.35-T)/0.35,0,1)" for a, b in f]
e = terms[0]
for t in terms[1:]: e = f"max({e},{t})"
print(e)
PY
)
DUR=$(python3 -c "import json;print(json.load(open('troika/voice.json'))['duration'])")
ffmpeg -y -v error -stats -i out/troika/video_anim.mp4 -i out/base/face.mov -i out/base/faceui.png \
 -f lavfi -i "color=black:s=16x16:r=60:d=${DUR},format=gray" -filter_complex \
 "[3:v]geq=lum='255*(${K})',scale=1080:1920,format=gray[m];\
[1:v]tpad=stop_mode=clone:stop_duration=12,fps=60,trim=0:${DUR},setpts=PTS-STARTPTS[f0];[f0][2:v]overlay=0:0[f1];[f1]ass=out/base/faces.ass:fontsdir=troika/fonts/ass,format=yuva420p[f2];\
[f2][m]alphamerge[face];[0:v][face]overlay=0:0,format=yuv420p[v]" \
 -map "[v]" -an -c:v libx264 -crf 16 -preset medium -r 60 -t "${DUR}" out/troika/video_9x16.mp4
