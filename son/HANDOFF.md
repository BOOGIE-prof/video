# son — «Почему лучше засыпать с 22 до 23»

Стиль «Ночной циферблат»: тёмно-синяя ночь, 24-часовой циферблат как сквозной образ (мелатонин — сиреневый
«прилив» по кругу), тёплый свет лампы против холодного света экрана, шрифты Oswald + Inter Display.
Чистая анимация с озвучкой (Piper TTS, голос ru_RU-irina-medium). 145,8 с, 9:16 1080×1920, 60 fps.
Правила канала — в `plexus/HANDOFF.md`. Научная проверка и источники — `son/docs/science.md`.

Сборка (из папки `son/`, SK — путь скилла motion-reel):
1. Текст озвучки: `son/audio/script.py`. Фразы озвучиваются Piper в `son/audio/lines/NN_id.wav`
   (`python3 -m piper -m ru_RU-irina-medium.onnx -f ... --length-scale 0.93`; модель с huggingface rhasspy/piper-voices).
2. `cd son/audio && python3 voice.py` — vo.wav (EQ, компрессия, лёгкая комната, −16 LUFS), voice.json, timeline.js.
3. `uv run son/audio/score.py` — музыка (night lo-fi 72 BPM) + beats.json; разделы берутся из voice.json.
4. `node $SK/scripts/render.mjs --film son --format 9x16 --video-only --workers 4`
5. `node $SK/scripts/sfx.mjs son`, затем `node $SK/scripts/mix.mjs son --music-db -7 --sfx-db -8`
6. Обложка: `node tools/cover.mjs deliverables/son_cover.png`.

Заметки:
- Генерация Edge TTS отсюда заблокирована; ElevenLabs без ключа недоступен. Silero не используется
  (загрузка модели исполняет pickle-код).
- BioRender: использованы мозг и сердце из прошлого ролика (troika); AI-кредиты BioRender закончились.
- Все цифры в кадре — из `docs/science.md`; подпись «наблюдение: связь, а не доказанная причина» оставлена намеренно.
