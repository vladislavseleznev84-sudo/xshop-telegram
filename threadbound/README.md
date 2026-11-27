# THREADBOUND — «Нить между нами»

Атмосферный 2D пиксель-арт платформер: два существа, связанные магической нитью, поднимаются к источнику света.
Без зависимостей: один HTML-файл, Canvas 2D, WebAudio. Работает в браузере iPhone.

- `src/` — исходники (по порядку номеров): утилиты, уровень, мир и физика нити, графика, эффекты, игра, UI, сюжет, ввод, звук.
- `build.cjs` — собирает `dist/index.html` (`node build.cjs`).
- `tools/` — тесты: `puzzles.cjs` (механики), `reach_all.cjs` (проходимость уровня ботом), `sim.cjs`, скриншоты через Playwright.
- Сюжет расширяется данными в `src/06c_story.js` (`STORY_DATA`): новые главы = новые записи.

## Тесты
- `node tools/puzzles.cjs` — механики, все контрольные точки, сохранение/загрузка, лифт, спасение
- `node tools/reach_all.cjs sol` — бот проверяет, что уровень проходим
- `cd tools && node input_check.js && node audio_check.js` — управление и звук
- `node tools/e2e.cjs`, `node tools/multitouch.cjs` — браузер (Playwright): сюжет, концовки, сохранения, мультитач, FPS
- `backup/threadbound-v0.1.html` — резервная копия предыдущей версии
