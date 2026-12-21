# son — «Почему лучше засыпать с 22 до 23»

Стиль «Ночной циферблат»: тёмно-синяя ночь, 24-часовой циферблат как сквозной образ (мелатонин — сиреневый
«прилив» по кругу), тёплый свет лампы против холодного света экрана, шрифты Oswald + Inter Display.
Чистая анимация без голоса (как «Седина»): крупные подписи на экране + музыка + звуки. 92,2 с, 9:16 1080×1920, 60 fps.
Правила канала — в `plexus/HANDOFF.md`. Научная проверка и источники — `son/docs/science.md`.
v1 была с синтезированной озвучкой (Piper) — автору не понравился голос, v2 переделана в текстовую.

Сборка (из папки `son/`, SK — путь скилла motion-reel):
1. `python3 son/captions.py` — подписи и тайминг (voice.json, timeline.js, film.json duration).
2. `uv run son/audio/score.py` — музыка (night lo-fi 72 BPM, ведёт ролик) + beats.json.
3. `node $SK/scripts/render.mjs --film son --format 9x16 --video-only --workers 4`
4. `node $SK/scripts/sfx.mjs son`, затем `node $SK/scripts/mix.mjs son --music-db -2 --sfx-db -5`
5. Обложка: `node tools/cover.mjs deliverables/son_cover.png`.

Заметки:
- BioRender: использованы мозг и сердце из прошлого ролика (troika); AI-кредиты BioRender закончились.
- Все цифры в кадре — из `docs/science.md`; подпись «наблюдение: связь, а не доказанная причина» оставлена намеренно.
