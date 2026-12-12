# Прогресс

## 2026-12-12 — Каркас каталогов и зависимости

Собрана структура из `docs/architecture.md` без файлов реализации: каталоги `app`, `app/api`, `components`, `lib`, `prisma/migrations`. В корне — зависимости из `docs/tech-stack.md`, `.env.example`, `components.json`, `prisma.config.ts`, `vitest.config.mts`, скрипты `test` и `db:seed`.

Prisma CLI — 7.10.1, не rc-линия 8. `cacheComponents` выключен: `partialPrefetching` требует его, поэтому из `next.config.ts` убраны оба. Новых секретов нет. Модели Prisma не добавлялись.

`npm test`, `npm run lint` и `npm run build` прошли.

## 2026-12-12 — Правило архитектуры

При работе с архитектурой агент читает `.cursor/rules/architecture.mdc`. Условие записано в `AGENTS.md`, в описании правила и в начале `docs/architecture.md`.

## 2026-12-12 — Правила агента по темам

`AGENTS.md` сведён к оглавлению. Тематические правила вынесены в `.cursor/rules/`: `project`, `git-workflow`, `architecture`, `hr-processes`, `ui`, `dependencies`, `database`, `testing`, `verification`, `task-completion`.

Служебные блоки Next.js в `AGENTS.md` оставлены на месте. Новых переменных окружения нет. Схема базы не менялась.

## 2026-12-12 — Карта архитектуры

Собран `docs/architecture.md` по ТЗ, стеку и дизайну: контекст, модули, потоки чтения и записи, границы транзакций, модель данных, поверхность API и конфигурация.

Ссылки на него добавлены в `docs/TZ.md`, `docs/tech-stack.md`, `docs/Design.md` и в таблицу источников `AGENTS.md`.

Новых переменных окружения нет. Схема базы не менялась: нормативный список полей по-прежнему в разделе 12 ТЗ, в архитектуре — связи и ограничения.

Проверки `npm run lint` и `npm run build` не запускались: правка только в markdown. Файл `.cursor/rules/verification.mdc`, на который ссылается `AGENTS.md`, в репозитории отсутствует.
