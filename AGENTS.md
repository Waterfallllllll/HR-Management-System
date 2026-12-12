<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# HR Management System

Правила проекта лежат в `.cursor/rules/*.mdc`. Этот файл — оглавление. Перед работой прочитай правила, чьё условие совпало с задачей. Остальные не подгружай. Блоки Next.js выше обслуживает `next dev`, их не переносить в `.cursor/rules`.

Если условие выполнено, прочитай файл целиком и следуй ему. Совпадение с glob только помогает открыть правило вместе с файлом; условие задачи важнее.

| Правило | Когда читать |
| --- | --- |
| [project.mdc](.cursor/rules/project.mdc) | Любая задача в этом репозитории: до ответа о поведении продукта и до первой правки. |
| [git-workflow.mdc](.cursor/rules/git-workflow.mdc) | Старт фичи, рефакторинга или бага, до первой правки кода. Не читать для вопроса, обзора документа и правки только markdown. |
| [architecture.mdc](.cursor/rules/architecture.mdc) | Любая работа с архитектурой проекта: слои, потоки, границы модулей, правка `docs/architecture.md`, страницы, actions, route handlers, `proxy.ts`, `lib/`. Читать этот файл до правок. |
| [hr-processes.mdc](.cursor/rules/hr-processes.mdc) | Сотрудники, оформление, отпуска, календарь, остатки, увольнение. |
| [ui.mdc](.cursor/rules/ui.mdc) | Вёрстка, компоненты, оболочка, тема, тексты интерфейса, `docs/Design.md`. |
| [dependencies.mdc](.cursor/rules/dependencies.mdc) | Установка пакета, правка `package.json`, выбор библиотеки. |
| [database.mdc](.cursor/rules/database.mdc) | Схема Prisma, миграция, индексы, связи. Вместе с ним читай навык postgres-patterns, на который правило ссылается. |
| [testing.mdc](.cursor/rules/testing.mdc) | Новый функционал, который нужно покрыть тестом, или правка кода, у которого тесты уже есть. |
| [verification.mdc](.cursor/rules/verification.mdc) | Конец реализации и любое заявление, что код собран, проходит линт или тесты. |
| [task-completion.mdc](.cursor/rules/task-completion.mdc) | Задача сделана, осталось отчитаться. Журнал `docs/progress.md`, проверка по security-review, схема базы — только если она менялась. |

Несколько условий сразу — прочитать каждое совпавшее правило. Пример: форма одобрения отпуска требует `project`, `architecture`, `hr-processes` и `ui`. Вопрос «какие статусы у заявки» требует только `project` и `hr-processes`.
