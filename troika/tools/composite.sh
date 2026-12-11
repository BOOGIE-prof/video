#!/usr/bin/env bash
# Final picture: the animation (out/troika/video_anim.mp4) with the author's face cut in for every window
# in troika/timeline.js FACES; face shots get the nick pill + karaoke subtitles (tools/faces.py).
# Writes out/troika/video_9x16.mp4 (then: sfx.mjs, mix.mjs mux the sound onto it).
set -euo pipefail
cd "$(dirname "$0")/.."
EN=$(python3 -c "import json;print('+'.join(f'between(t,{a},{b})' for a,b in json.load(open('troika/voice.json'))['faces']))")
DUR=$(python3 -c "import json;print(json.load(open('troika/voice.json'))['duration'])")
ffmpeg -y -v error -stats -i out/troika/video_anim.mp4 -i out/base/face.mov -i out/base/faceui.png -filter_complex \
 "[1:v]tpad=stop_mode=clone:stop_duration=12,fps=60,trim=0:${DUR},setpts=PTS-STARTPTS[f0];[f0][2:v]overlay=0:0[f1];[f1]ass=out/base/faces.ass:fontsdir=troika/fonts/ass[face];[0:v][face]overlay=0:0:enable='${EN}',format=yuv420p[v]" \
 -map "[v]" -an -c:v libx264 -crf 16 -preset medium -r 60 -t "${DUR}" out/troika/video_9x16.mp4
