#!/usr/bin/env bash
# The author's six clips -> 1080x1920 60 fps, concatenated whole (picture only is used; sound: tools/base_audio.py)
set -euo pipefail
cd "$(dirname "$0")/.."; mkdir -p out/base
for i in 1 2 3 4 5 6; do
  ffmpeg -y -v error -i src/clip$i.mov -vf "scale=1080:1920:flags=lanczos,fps=60,format=yuv420p" -an -c:v libx264 -crf 16 -preset fast out/base/p$i.mov
done
printf "file 'p%d.mov'\n" 1 2 3 4 5 6 > out/base/list.txt
ffmpeg -y -v error -f concat -safe 0 -i out/base/list.txt -c copy out/base/face.mov
