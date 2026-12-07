# sedina — «Вырвешь седой волос — вырастет больше?»

Стиль «Макро-микроскоп», 55 с, 9:16 1080×1920, 60 fps. Правила канала — в `plexus/HANDOFF.md`.

- Фильм: `sedina/film.js` (кадр = функция времени), план — `sedina/docs/shotlist.md`.
- Музыка: `uv run sedina/audio/score.py` (пишет audio/music.wav, beats.json).
- Рендер (из папки `sedina/`, путь SK — скилл motion-reel):
  `node $SK/scripts/render.mjs --film sedina --format 9x16 --video-only --workers 4`,
  затем `node $SK/scripts/sfx.mjs sedina` и `node $SK/scripts/mix.mjs sedina` → `out/sedina/final.mp4`.
- Обложка: `node tools/cover.mjs deliverables/sedina_cover.png`.
- Готовое: `deliverables/` (сжатое видео CRF 21, обложка, текст под видео).
- BioRender использован только как образец строения фолликула (шаблон «Hair Follicle Anatomy»);
  всё нарисовано кодом, изображения BioRender в ролик не вставлены.
