# troika — «Правило трёх»

По сценарию «Правило трёх» (PDF от автора), голос — видео автора из релиза v11 репозитория (6 клипов MOV).
Правила канала — в `plexus/HANDOFF.md`. План — `troika/docs/shotlist.md`.

Сборка (из папки `troika/`, SK — путь к скиллу motion-reel):
1. Клипы: скачать ассеты релиза v11 в `src/`, переименовать по времени съёмки в clip1..6.mov
   (`src/` в git не хранится — исходники лежат в релизе). Расшифровка: faster-whisper medium → `src/words.json`.
2. Голос: `uv run troika/audio/voice.py` → `troika/audio/vo.wav`, `troika/voice.json`.
3. Музыка: `uv run troika/audio/score.py` → `music.wav`, `beats.json` (75 bpm = сердцебиение).
4. `node $SK/scripts/render.mjs --film troika --format 9x16 --video-only --workers 4`,
   `node $SK/scripts/sfx.mjs troika`, `node $SK/scripts/mix.mjs troika` (голос + приглушение музыки под голос).
5. Обложка: `node tools/cover.mjs deliverables/troika_cover.png`.
