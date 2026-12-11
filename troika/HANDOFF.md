# troika — «Правило трёх»

По сценарию «Правило трёх» (PDF от автора); звук и лицо — видео автора из релиза v11 репозитория (6 клипов MOV).
Правила канала — в `plexus/HANDOFF.md`. План — `troika/docs/shotlist.md`.

v2 (после замечаний автора):
- Клипы идут ЦЕЛИКОМ, слова не вырезаются, темп/шумодав/компрессия не применяются — только одна
  постоянная громкость на клип, чтобы клипы звучали ровно (`tools/base_audio.py`).
- Лицо автора — только в начале каждого из 6 клипов (первые 5 слов), с плавным переходом 0,3 с и названием
  главы поверх лица; дальше до конца клипа — анимация. Окна — `troika/voice.json` → `faces`, правило в `troika/audio/voice.py`.
- Фон тёмно-зелёный; в анимации нет карточек глав (они на кадрах с лицом); финал — цитата + ник, без вопроса
  (по просьбе автора).
- Анатомия — иллюстрации BioRender (`troika/assets/br/*.png`, вырезаны из листов sheet1..5),
  подпись «Created with BioRender.com» на кадрах убрана по просьбе автора (осталась в описании поста).
  Для публикации нужен план BioRender, разрешающий публикацию.
- Сцены написаны на таймлайне v1; `film.js` переводит итоговое время в него через `TMAP`.

Сборка (из корня `troika/`, SK — путь к скиллу motion-reel):
1. Клипы: ассеты релиза v11 в `src/`, по времени съёмки clip1..6.mov (`src/` в git не хранится).
   Расшифровка: faster-whisper medium → `src/words.json`.
2. Видео лица: каждый клип → 1080×1920 60 fps `out/base/p1..6.mov`, склейка `out/base/face.mov`
   (`tools/face_video.sh`); голос: `uv run tools/base_audio.py` → `troika/audio/vo.wav`.
3. Тайминги: `python3 troika/audio/voice.py` → `voice.json`, `timeline.js`;
   `uv run tools/faces.py` → `out/base/faces.ass` (субтитры на лице) + `faceui.png` (плашка ника).
4. Музыка: `uv run troika/audio/score.py` → `music.wav`, `beats.json`.
5. `node $SK/scripts/render.mjs --film troika --format 9x16 --video-only --workers 4`,
   переименовать `out/troika/video_9x16.mp4` → `video_anim.mp4`, `tools/composite.sh` (лицо поверх анимации),
   `node $SK/scripts/sfx.mjs troika`, `node $SK/scripts/mix.mjs troika --music-db -6 --sfx-db -6`.
6. Обложка с лицом автора (кадр клипа 2 @ 12,1 с, три пальца): `node tools/cover_face.mjs deliverables/troika_cover.png`;
   запасная с яйцеклеткой: `node tools/cover.mjs deliverables/troika_cover_egg.png`.
