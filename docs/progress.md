# Прогресс

## 2026-12-15 — Оценка оптимизации и точечные правки

По навыку optimization-review: Redis, очереди, `use cache` и CDN вне MVP. Числовых бюджетов CWV в ТЗ нет; ориентир — демо-данные и один HR-пользователь. Индексы Prisma из раздела 12 ТЗ уже закрывают списки и фильтры.

Сделано в коде: обзор читает сотрудников одним запросом (задачи оформления из той же выборки), заявки только `PENDING`/`APPROVED`, праздники — за год сегодняшней даты; журнал на странице режется в SQL (`count` + `skip`/`take`), подписи сущностей только для текущей страницы; графики Recharts на обзоре грузятся через `next/dynamic`, блок графиков с `content-visibility: auto`.

Не трогали: схему индексов, Redis, воркеры, `use cache`, React Query.

Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `lib/hr/dashboard.ts`, `lib/hr/audit-service.ts`, `components/dashboard/overview.tsx`.

`npm run lint` прошёл. `npm run test:unit` — 151. `npm run test:integration` — 18. `npm run build` не запускался.

## 2026-12-15 — README: локальная база через `npx prisma dev`

В `README.md` добавлен раздел про `npx prisma dev`: установка зависимостей, запуск сервера, копирование `DATABASE_URL` в `.env`, режим `--detach`, `ls` и `stop`. Requirements и таблица переменных указывают, что база может быть обычным PostgreSQL или URL от этой команды. Docker по-прежнему не входит в проект.

Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `README.md`.

## 2026-12-13 — Клиент Prisma в CI

Модульный набор обзора не запускался: импорт `lib/hr/dashboard.ts` тянет `lib/db/prisma.ts`, а тот — `@/generated/prisma/client`. Каталог `generated/` в git не входит, пайплайн после `npm ci` сразу звал тесты. Теперь линт и каждый слой тестов сначала выполняют `prisma generate`. Генерация базу не открывает. В `prisma.config.ts` строка подключения читается через `process.env.DATABASE_URL`, поэтому CI без `.env` её не роняет. Тесты по-прежнему идут без `DATABASE_URL` и без PostgreSQL.

Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `.github/workflows/ci.yml`, `prisma.config.ts`, `docs/tech-stack.md`.

`npx prisma generate` прошёл без `.env` и без `DATABASE_URL`. `npm run lint` прошёл. `npm run test:unit` — 151 тест, включая обзор. `npm run test:integration` — 18. `npm run build` не запускался.

## 2026-12-13 — Английские имена и должности в демо

Имена и должности сотрудников в seed переведены на английский и совпадают с почтой: Elena Varga, Head of Engineering и остальные 15 карточек. Строки журнала в демо-наборе используют те же имена. Темы писем остаются строками раздела 9 ТЗ.

Новых переменных `.env` нет. Схема базы не менялась. Чтобы экран показал новые имена, нужен повторный seed.

Файлы: `lib/hr/demo-data.ts`.

## 2026-12-13 — README на английском

`README.md` переведён на английский. Добавлен раздел про смену порта базы: правится только порт в `DATABASE_URL`, процессы перезапускаются, пустую базу поднимают миграцией и seed.

Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `README.md`.

## 2026-12-13 — Вёрстка таблицы сотрудников

На `/employees` колонки больше не делятся поровну. Имя, почта и должность остаются в одну строку, высота строки 52px. Если таблица шире карточки, она прокручивается внутри карточки, страница при этом не скроллится. На ширине 1280px все шесть колонок видны без прокрутки.

Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `components/employees/employee-table.tsx`.

## 2026-12-13 — README запуска и входа

`README.md` описывает Northwind HR, требования Node.js и PostgreSQL, копирование `.env.example`, `prisma migrate reset`, `npm run dev` и вход Киры Соколовой. Пароль в файл не записан: он берётся из `DEMO_HR_PASSWORD` на момент seed.

Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `README.md`.

## 2026-12-13 — CI на GitHub Actions

Пуш в любую ветку запускает `.github/workflows/ci.yml`. Отдельные задания: линт и три слоя тестов — `test:unit`, `test:integration`, `test:component`. Node.js 24, установка через `npm ci` по lockfile. PostgreSQL, `.env` и секреты пайплайну не нужны: интеграционные тесты идут в памяти транзакций.

Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `.github/workflows/ci.yml`.

## 2026-12-13 — Тесты сервисов и компонентов

Модульные тесты дней, пересечений и статусов не менялись. К ним добавлены интеграционные тесты сервисов и компонентные тесты ключевых экранов.

Интеграция идёт через память транзакций, без PostgreSQL и без `.env`. Заявка на 21–30 декабря 2026 сохраняется как `PENDING` на 7 дней и не тратит остаток. Общий граничный день — `LEAVE_OVERLAP`, соседний день и `REJECTED` не блокируют. Ожидающие дни резервируют остаток. Одобрение увеличивает `usedDays` и ставит письмо `SKIPPED`, если ключа Resend нет. Отклонение остаток не меняет. Отмена одобренного ежегодного возвращает дни, а порча остатка останавливает отмену. Создание сотрудника пишет 6 задач, остаток 20 и журнал. Чужая почта — `EMAIL_TAKEN`. Обязательную задачу нельзя пропустить, активация ждёт закрытия обязательных. Старт увольнения ставит `OFFBOARDING` и не даёт новую заявку. Завершение отменяет только ожидающие заявки. Отмена процедуры возвращает прежний статус и не трогает уже `DONE`. `proxy` без cookie ведёт страницу на вход и отвечает API `401`. `GET` обзора и журнала без сессии — `401`, плохой фильтр журнала — `400`.

Компоненты в jsdom: форма показывает «Working days: 7», «Calendar days: 10» и «Working days: 0», а ошибку пересечения выводит над формой. У ожидающей заявки есть Approve и Reject, у одобренной — Cancel leave, отклонение без причины не уходит на сервер. Вход показывает одну ошибку «Incorrect email or password.». Бейдж пишет статус текстом.

Команды: `npm test` для всех слоёв, `npm run test:unit`, `npm run test:integration`, `npm run test:component`. Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `vitest.config.mts`, `vitest.setup.ts`, `tests/support/memory-prisma.ts`, интеграционные тесты сервисов, `proxy` и GET-маршрутов, компонентные тесты формы заявки, кнопок решения, входа и бейджа, `package.json`, `docs/tech-stack.md`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты: 180. Эталон `countLeaveDays` не менялся.

## 2026-12-12 — Письма после коммита

Активация, одобрение и отклонение отпуска и завершение увольнения по-прежнему пишут `Notification` со статусом `PENDING` в той же транзакции, что и журнал. После коммита `deliverNotification` вызывает Resend. Пустой или пробельный `RESEND_API_KEY` ставит `SKIPPED` и не вызывает Resend. Успех ставит `SENT` и `sentAt`. Ошибка или исключение Resend ставит `FAILED` и текст до 500 символов; ключ и строка базы из текста вырезаются. Исключение в форму не попадает, операция HR не откатывается. Повторная отправка уже закрытого письма не делается.

Если письмо не `SENT`, рядом с toast успеха появляется второй, нейтральный: «Saved. The email was not sent.» Успех активации — «Onboarding finished», одобрения — «Request approved», отклонения — «Request rejected», завершения увольнения — «Offboarding completed». Toast справа сверху, 4 секунды.

Проверено на локальной базе без ключа Resend и в браузере: одобрение неоплачиваемого отпуска Оливера оставило заявку `APPROVED`, письмо `LEAVE_APPROVED` стало `SKIPPED` с пустыми `sentAt` и `error`. На экране были оба toast: зелёный «Request approved» и белый «Saved. The email was not sent.» После проверки seed восстановлен. Схема базы не менялась. Новых переменных `.env` нет. Добавлен пакет `sonner`.

Файлы: `lib/hr/email-delivery.ts`, `lib/hr/email-delivery.test.ts`, `lib/hr/notification-copy.test.ts`, `lib/hr/notifications.ts`, `components/ui/sonner.tsx`, `components/shared/save-toast.ts`, правки сервисов, действий, диалогов активации, заявки и увольнения, `app/layout.tsx`, `package.json`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты: 151. Эталон `countLeaveDays` не менялся.

## 2026-12-12 — Агрегаты обзора и чтение журнала

Обзор и журнал читают PostgreSQL. Четыре числа: все сотрудники, `ACTIVE`, `ONBOARDING` и заявки `PENDING`. Ближайшие отпуска — до пяти одобренных, дата начала от сегодня до сегодня+30. Открытые процессы: сначала увольнения `IN_PROGRESS` по дате увольнения, затем оформление по дате выхода и фамилии, прогресс обязательных задач. График отделов считает только `ACTIVE`. График дней раскладывает даты, вошедшие в подсчёт одобренных заявок, по месяцам года сегодняшней даты; праздники берутся из таблицы `Holiday`. Последние восемь строк журнала и `/audit` читают `AuditLog`: 20 строк, новые сверху, фильтр `entityType`, английская подпись действия и ссылка на карточку. `GET /api/dashboard` и `GET /api/audit` вызывают те же функции. Без сессии ответ 401 `UNAUTHORIZED`, плохой query журнала — 400 `VALIDATION_ERROR`. Поле `metadata` журнала в JSON не попадает. Чтение журнала вынесено в `audit-service.ts`, чтобы клиентский фильтр не тянул клиент базы.

Проверено на локальной базе со seed и в браузере: числа 16, 10, 3 и 3 совпадают со списками сотрудников, активных, оформления и ожидающих заявок. В графике отделов Sales равен 1, уволенного Виктора в столбцах нет. Ближайшие отпуска: Джон 21–30 декабря, затем Прия и Феликс с 4 января. Открытые процессы: Айла 5 из 5, Феликс 2 из 5, Хлоя, Кендзи и Нора. Журнал показывает 18 строк, фильтр Offboarding — 4, верхняя запись «Employee created» ведёт на карточку Норы. Схема базы не менялась. Новых переменных `.env` нет.

Файлы: `lib/hr/dashboard.ts`, `lib/hr/audit-service.ts`, `lib/api/http.ts`, `app/api/dashboard/route.ts`, `app/api/audit/route.ts`, правки `app/(app)/audit/page.tsx`, `lib/validators/audit-list.ts` и его теста.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты: 143. Эталон `countLeaveDays` не менялся.

## 2026-12-12 — Сервисы увольнения

Старт, задачи, завершение и отмена пишут PostgreSQL одной транзакцией вместе с журналом. Старт доступен для `ACTIVE` и `ONBOARDING`, если нет другой процедуры `IN_PROGRESS`: сотрудник становится `OFFBOARDING`, прежний статус сохраняется, создаются шесть задач шаблона. В описании задачи future-leave фиксируется число будущих одобренных отпусков. Эти заявки не отменяются. Обязательную задачу пропустить нельзя. Завершение после закрытия обязательных задач ставит `TERMINATED` и дату из процедуры, открытые `PENDING` этого сотрудника становятся `CANCELLED` с причиной «Employee was terminated before the request was decided», одобренные заявки и `usedDays` не меняются. После коммита письмо `SKIPPED`, если ключа Resend нет. Отмена возвращает прежний статус, незакрытые задачи становятся `CANCELLED`, уже `DONE` остаются `DONE`. Повторный старт после отмены разрешён. Список: сначала `IN_PROGRESS` по дате увольнения, затем остальные по `createdAt` от новых к старым.

Проверено на локальной базе со seed и в браузере: Феликса нельзя завершить, пока обязательные задачи открыты, его будущий отпуск остаётся одобренным; отмена завершённой процедуры Виктора отвергается. Старт Оливера даёт шесть задач и статус Offboarding, новая заявка для него не создаётся, отмена возвращает Active. Завершение отдельной проверки ставит Terminated, дату процедуры, отменяет его ожидающую заявку и не трогает остаток; после проверки seed восстановлен. Схема базы не менялась. Новых переменных `.env` нет.

Файлы: `lib/hr/offboarding-service.ts`, `lib/hr/offboarding-transitions.ts`, `lib/hr/notifications.ts`, `lib/actions/offboarding.ts`, `lib/validators/offboarding-task.ts`, правки `offboarding.ts`, `status.test.ts`, страниц и диалогов увольнения, меню задач.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты: 142. Эталон `countLeaveDays` не менялся.

## 2026-12-12 — Сервисы отпусков

Заявка, решение и календарь читают и пишут PostgreSQL. Создание идёт одной транзакцией: сотрудник только `ACTIVE`, диапазон внутри одного года, `countLeaveDays` по таблице `Holiday`, пересечение с `PENDING` и `APPROVED` включая общий граничный день, для ежегодного `countedDays` не больше доступного минус чужие ожидающие. Снимок дней пишется в заявку, `usedDays` на создании не меняется. Одобрение заново проверяет статус, пересечение и остаток, для ежегодного увеличивает `usedDays` и после коммита ставит письмо `SKIPPED`, если ключа Resend нет. Отклонение требует причину и остаток не трогает. Отмена одобренного ежегодного возвращает `countedDays`, иначе `BALANCE_CORRUPT` и запись не происходит. Строка остатка следующего года создаётся при первой ежегодной заявке. Календарь месяца берёт одобренные и ожидающие заявки с сервера.

Проверено на локальной базе со seed: список хранит 7 дней Джона, 25 декабря показывает праздник и его заявку, заявка на 22–23 декабря не создаётся (`LEAVE_OVERLAP`), день Ханне в декабре 2026 даёт `INSUFFICIENT_BALANCE`, касание 30 декабря с ожидающей заявкой Елены — пересечение. Временная заявка Елене на 14–16 декабря сохранилась как `PENDING` на 3 дня без роста `usedDays`, после одобрения `usedDays` вырос на 3 и письмо стало `SKIPPED`, после отмены дни вернулись и заявка ушла с календаря. Проверочные строки удалены, остаток Елены снова как в seed. В браузере список показывает 23 заявки, форма считает «Working days: 2» и показывает текст пересечения, у ожидающей заявки открывается диалог одобрения. Схема базы не менялась. Новых переменных `.env` нет.

Файлы: `lib/hr/overlap.ts`, `lib/hr/overlap.test.ts`, `lib/hr/leave-service.ts`, `lib/hr/notifications.ts`, `lib/actions/leaves.ts`, правки `leaves.ts`, `leave-request.ts`, `leave-calendar.ts`, страниц отпусков, формы и диалогов заявки.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты: 137. Эталон `countLeaveDays` не менялся.

## 2026-12-12 — Сервисы сотрудников и оформления

Сервисы пишут сотрудника, задачи оформления, остаток и журнал в одной транзакции. Создание ставит `ONBOARDING`, копирует шесть задач шаблона и остаток 20 дней на год даты выхода. Обязательную задачу пропустить нельзя (`TASK_REQUIRED`). Активация только после закрытия обязательных задач и подтверждения диалога: статус `ACTIVE`, журнал, `Notification` `PENDING`, после коммита письмо `SENT` / `SKIPPED` / `FAILED`. Корректировка остатка меняет `adjustmentDays` и отвергает отрицательный итог. Чтение списка, карточки и очереди оформления идёт из PostgreSQL. Чистые хелперы отделены от Prisma, чтобы клиентские компоненты не тянули `pg`.

Проверено на локальной PostgreSQL со seed: дубликат почты Хлои даёт `EMAIL_TAKEN`, Mark Evans получает 6 задач и остаток 20, skip договора — `TASK_REQUIRED`, после пяти обязательных Done и «Make active» статус Active и письмо `SKIPPED` без ключа Resend. Схема базы не менялась. Новых переменных `.env` нет.

Файлы: `lib/hr/employee-service.ts`, `lib/hr/onboarding-service.ts`, `lib/hr/get-employee-card.ts`, `lib/hr/notifications.ts`, `lib/hr/calendar-date.ts`, `lib/hr/service-error.ts`, `lib/hr/onboarding-transitions.ts`, `lib/hr/status.test.ts`, `lib/actions/employees.ts`, `lib/validators/onboarding-task.ts`, правки `employees.ts`, `onboarding.ts`, `audit.ts`, форм и диалогов сотрудника.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты: 133. Правила дней отпуска и пересечений не менялись.

## 2026-12-12 — Сессия, вход и выход

`proxy.ts` пускает запрос только с подписанной cookie `hr_session`. Без неё страница уходит на `/login`, а `GET /api/*` отвечает 401 и `UNAUTHORIZED`. Публичный путь один: `/login`. Статика Next и файлы из `public` в matcher не входят. Срок `exp` и строка пользователя в базе здесь не проверяются: это делает `getCurrentUser` на действии и на странице входа.

Вход сверяет пароль с хешем `scrypt` через `timingSafeEqual`. Неверная пара почты и пароля даёт одну ошибку «Incorrect email or password.» Cookie: HttpOnly, SameSite=Lax, Path=/, 7 дней, Secure при `NODE_ENV=production`. Значение — `<payload>.<signature>`, payload — base64url JSON `{ userId, exp }`, подпись — HMAC-SHA256 ключом `SESSION_SECRET` (не короче 32 символов). После входа открывается путь из query `next`, если он начинается с `/` и не содержит `//`, иначе обзор. Живая сессия на `/login` возвращает на `/`. «Log out» снимает cookie и открывает вход.

Проверено в браузере на `next start`: `/employees` без cookie уходит на вход, неверный пароль не пускает, верный открывает сотрудников, повторный `/login` возвращает на обзор, выход снова закрывает `/employees`. `GET /api/employees` без cookie — 401. `/file.svg` и `/favicon.ico` отдаются без редиректа. Клиент Prisma создаётся на первом запросе, чтобы сборка входа не требовала базу до запроса. Новых переменных нет: локальный `.env` заполнен и не коммитится. Схема базы не менялась.

Файлы: `proxy.ts`, `lib/auth/password.ts`, `lib/auth/password.test.ts`, `lib/auth/session.ts`, `lib/auth/session.test.ts`, `lib/auth/session-cookie.ts`, `lib/auth/authenticate.ts`, `lib/auth/current-user.ts`, `lib/actions/auth.ts`, `lib/actions/result.ts`, `lib/hr/errors.ts`, `lib/validators/login.ts`, `lib/db/prisma.ts`, `app/login/page.tsx`, `components/auth/login-form.tsx`, `components/layout/app-header.tsx`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты: 125. Правила дней отпуска и пересечений не менялись.

## 2026-12-12 — Демо-данные

Seed `prisma/seed.ts` поднимает набор раздела 15. Повторный запуск сначала удаляет строки в порядке зависимостей и создаёт набор заново. Исторические заявки, задачи, журнал и письма вставляются готовыми строками, сервисы не вызываются. Письма исторических событий записаны как `SENT` и в Resend не отправляются.

После вставки seed сверяет даты и остатки и проверяет инвариант: `usedDays` за год равен сумме `countedDays` одобренных ежегодных заявок этого сотрудника за этот год. Если инвариант нарушен, транзакция откатывается. Без `DEMO_HR_PASSWORD` seed останавливается до записи. Почта пользователя берётся из `DEMO_HR_EMAIL`, иначе `kira.sokolova@northwind.example`. Пароль хешируется как `scrypt` и в репозиторий не попадает.

Проверено на временной локальной PostgreSQL: seed прошёл дважды, инвариант сошёлся. У Елены за 2026 год `usedDays` равен 5, строки остатка Норы за 2026 нет, у Феликса в задаче future-leave одна будущая заявка, в журнале 18 строк. Сервер после проверки остановлен. Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `prisma/seed.ts`, `lib/hr/demo-data.ts`, `lib/hr/demo-data.test.ts`, `lib/hr/leave-balance-invariant.ts`, `lib/hr/leave-balance-invariant.test.ts`, `lib/hr/templates.ts`, `lib/hr/templates.test.ts`, `lib/hr/notification-copy.ts`, `lib/auth/password.ts`, `lib/auth/password.test.ts`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты: 119. Правила дней отпуска и пересечений не менялись.

## 2026-12-12 — Схема Prisma

В схеме модели раздела 12 ТЗ: `User`, `Department`, `Employee`, `LeaveBalance`, `LeaveRequest`, `OnboardingTask`, `OffboardingRecord`, `OffboardingTask`, `Holiday`, `Notification`, `AuditLog`. Идентификаторы `cuid`. Зарплата `Decimal(12, 2)`. Календарные даты — `date`. Время событий — `timestamptz(3)`. Связи `onDelete: Restrict`. `User` с `Employee` не связан. Доступные дни отдельным полем не хранятся. Один открытый offboarding уникальным индексом не ограничен.

Миграция `20261212160000_init` применена к временной локальной PostgreSQL: типы колонок и запрет удаления совпали со схемой, расхождений нет. Сервер после проверки остановлен. Клиент один: `lib/db/prisma.ts` через `PrismaPg`, синглтон на `globalThis`. Каталог `generated/` по-прежнему не коммитится.

Новых переменных `.env` нет.

Файлы: `prisma/schema.prisma`, `prisma/migrations/20261212160000_init/migration.sql`, `prisma/migrations/migration_lock.toml`, `lib/db/prisma.ts`, `eslint.config.mjs`, `docs/TZ.md`, `docs/architecture.md`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты: 109, без изменений правил дней, пересечений и статусов.

## 2026-12-12 — Журнал

Собран `/audit`. Описание «Who changed what». Фильтр Type: All, Employees, Leave, Offboarding. В адресе это `entityType`: пусто, `Employee`, `LeaveRequest`, `OffboardingRecord`. Неизвестный тип и страница дальше последней уходят на канонический адрес. Пустой фильтр в query не пишется.

Таблица: Time, Event, Record, HR employee. Время как `Dec 12, 2:30 PM`. Событие — английская подпись действия, не имя enum. Record — ссылка на карточку сотрудника, заявку или процедуру. Чужой тип, например вход, остаётся в общем списке без ссылки. 20 строк, новые сверху. Кнопок изменения нет.

Пустая база: «No activity yet», «Employee profiles, leave decisions, and offboarding will show up here», без кнопки. Фильтр без строк: то же название, «Change the query or reset the filters», «Reset filters».

Записей ещё нет: `listAudit` возвращает пустой список, пока нет схемы Prisma. Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `app/(app)/audit/page.tsx`, `app/(app)/audit/loading.tsx`, `components/audit/audit-filters.tsx`, `components/audit/audit-table.tsx`, `lib/hr/audit.ts`, `lib/hr/audit.test.ts`, `lib/validators/audit-list.ts`, `lib/validators/audit-list.test.ts`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты покрывают query, 20 строк, порядок по времени, английские подписи и ссылки трёх типов. Правила дней отпуска и пересечений не менялись.

## 2026-12-12 — Обзор

Собран экран `/`. Описание «Company status for today». Четыре карточки: «All employees» ведёт на `/employees`, «Active» на `/employees?status=ACTIVE`, «New» на `/onboarding` (это статус `ONBOARDING`, не «создан за 30 дней»), «Awaiting decision» на `/leaves?status=PENDING`. Число — ссылка вместе с подписью.

Ниже две колонки: «Upcoming leave» шире, «Open processes» уже. Ближайшие отпуска — до пяти одобренных заявок, дата начала от сегодня до сегодня+30. Строка: имя, тип, диапазон `YYYY-MM-DD`. Пусто: «No approved leave in the next month». Открытые процессы: сначала увольнения `IN_PROGRESS` по дате увольнения, затем оформление по дате выхода и фамилии. У строки имя-ссылка и полоса «N of M required». Не больше шести строк. Если строк больше, ссылка «All processes»: на `/offboarding`, когда среди скрытых есть увольнение, иначе на `/onboarding`. Пустая карточка процессов: «No open processes».

Два графика Recharts высотой 260px. «Active by department» считает только `ACTIVE`, цвет `primary`. Уволенный и человек в оформлении в столбцы не входят. «Approved leave days by month» раскладывает дни одобренных заявок по месяцам дат, которые вошли в подсчёт, за год сегодняшней даты. Месяц без дней — столбец 0. Если посчитанных дней нет, подпись «Not enough data», без выдуманных чисел. «Recent activity» — восемь последних строк журнала, время как `Dec 12, 2:30 PM`. Пусто: «No activity yet».

Записей ещё нет: `getDashboard` возвращает нули и пустые списки, пока нет схемы Prisma. Страница ждёт запрос через `connection()`, чтобы «сегодня» не застыло на дате сборки. Новых переменных `.env` нет. Схема базы не менялась. Компонент `chart` поставлен CLI shadcn. Версию `recharts` CLI хотел понизить до 3.8.0, оставлена уже установленная 3.11.3.

Файлы: `app/(app)/page.tsx`, `app/(app)/loading.tsx`, `components/dashboard/overview.tsx`, `components/dashboard/bar-chart.tsx`, `components/ui/chart.tsx`, `lib/hr/dashboard.ts`, `lib/hr/dashboard.test.ts`, `lib/hr/leave-days.ts`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты покрывают четыре числа и ссылки, окно ближайших отпусков, порядок и предел процессов, график отделов без уволенного, раскладку дней по месяцам и восемь строк журнала. Подсчёт `countLeaveDays` не менялся: даты подсчёта вынесены в `countedLeaveDates`, эталон 7 дней на месте.

## 2026-12-12 — Увольнения: список, форма и карточка

Собраны `/offboarding`, `/offboarding/new` и `/offboarding/{id}`. Описание «Offboarding checklist. The system only records access.», кнопка «New offboarding». Фильтр статуса. Таблица: Employee, Last day, Reason, Progress, Status. Причины: Resignation, Mutual agreement, Contract end, Other. Статусы процедуры: In progress, Completed, Cancelled. 10 строк. Пустая база: «No offboarding cases», «A case creates a checklist and does not change access by itself», «New offboarding». Фильтр без строк — «Reset filters».

Форма 720px: Employee среди Active и Onboarding без открытой процедуры, Last day, Reason, Comment. Комментарий обязателен для Other, 3–500. Чужой `employeeId` в адресе не выбирается. Если у человека есть одобренные отпуска с `startDate` сегодня или позже, под формой список и текст, что система их не отменит. «Start offboarding» открывает диалог «Start offboarding?» / «Start».

Карточка: имя на карточку сотрудника, Last day, Reason, бейдж, полоса прогресса, `TaskRow` без срока (в модели задачи увольнения нет `dueDate`). У `IN_PROGRESS` — «Cancel offboarding» и диалог «Restore the employee's previous status?». Пока обязательные задачи не `DONE`, «Complete offboarding» неактивна и перечисляет оставшиеся. Когда готово — опасный диалог «Complete offboarding?» с фразой про доступы. В Completed и Cancelled меню задач скрыто. Добавлен бейдж `CANCELLED` для задач.

Процедур ещё нет: `listOffboarding`, `listOffboardingEmployees` и `getOffboardingRecord` возвращают пусто, пока нет схемы Prisma. Диалоги пока ничего не записывают. Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `app/(app)/offboarding/page.tsx`, `loading.tsx`, `new/page.tsx`, `new/loading.tsx`, `[id]/page.tsx`, `[id]/loading.tsx`, `components/offboarding/*`, `lib/hr/offboarding.ts`, `lib/hr/offboarding.test.ts`, `lib/validators/offboarding.ts`, `lib/validators/offboarding.test.ts`, `lib/validators/offboarding-list.ts`, `lib/validators/offboarding-list.test.ts`, правки `TaskRow`, `StatusBadge`, `ConfirmDialog`, `employee-card`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты покрывают query списка, поля формы, команды и диалоги карточки. Правила дней отпуска и пересечений не менялись.

## 2026-12-12 — Календарь месяца

Собрана `/leaves/calendar`. Описание «Approved leave is filled, pending leave is outlined». Навигация ссылками «Back» и «Next», заголовок «December 2026». Сетка с понедельника по воскресенье. В ячейке число и до двух имён; если людей больше, текст «+N». Имя ведёт на заявку. Одобренная заявка залита, ожидающая обведена. Отклонённые и отменённые на сетку не попадают. Диапазон заявки виден каждым календарным днём, включая выходные. Корпоративный нерабочий день подписан под числом, фон ячейки нейтральный.

Месяц берётся из `?month=2026-12`. Пустой адрес — текущий месяц, без query. Неверный месяц уходит на текущий. Если в месяце нет одобренных и ожидающих заявок, над сеткой «No leave this month», «Approved and pending requests will appear on the grid», «Go to requests».

Заявок ещё нет: `getLeaveCalendar` возвращает пустой список, пока нет схемы Prisma. Три корпоративных дня для подписей берутся из политики, пока нет таблицы Holiday. Страница ждёт запрос через `connection()`, чтобы текущий месяц не застыл на дате сборки. Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `app/(app)/leaves/calendar/page.tsx`, `app/(app)/leaves/calendar/loading.tsx`, `components/leaves/leave-calendar-grid.tsx`, `lib/hr/leave-calendar.ts`, `lib/hr/leave-calendar.test.ts`, `lib/validators/leave-calendar.ts`, `lib/validators/leave-calendar.test.ts`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты покрывают понедельник как первый день, диапазон 21–30 декабря вместе с выходным и корпоративным днём, два имени и «+N», скрытие отклонённых и отменённых, переход года и query месяца. Подсчёт `countLeaveDays` и пересечения не менялись.

## 2026-12-12 — Карточка заявки

Собрана `/leaves/{id}`. Имя сотрудника ведёт на его карточку. Рядом бейдж статуса и кнопки. Сводка: тип, даты, снимок дней («Working days: 7» или «Calendar days: 10»), комментарий, кто и когда решил. Время решения в виде «Dec 12, 2:30 PM». Блок «How the days were counted»: у ежегодного, неоплачиваемого и Other выходные и корпоративные дни не считаются; у больничного считается каждый календарный день.

У `PENDING` кнопки «Approve» и «Reject». Одобрение спрашивает «Approve this request?». Для ежегодного отпуска дни списываются с остатка, для остальных статус становится Approved. Отклонение — опасная кнопка и диалог «Reject this request?» с полем Reason от 3 до 300 символов. Короткая причина остаётся в диалоге: «Enter a reason of at least 3 characters.»

У `APPROVED`, если сотрудник не Terminated, кнопка «Cancel leave» и диалог «Return the days to the balance?». Ежегодный отпуск возвращает дни, остальные типы остаток не меняют. `REJECTED` и `CANCELLED` только для просмотра, с причиной решения.

Заявки ещё нет: `getLeaveRequest` возвращает пусто, неизвестный id показывает «Record not found.». Верный диалог пока ничего не записывает. Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `app/(app)/leaves/[id]/page.tsx`, `app/(app)/leaves/[id]/loading.tsx`, `components/leaves/leave-request-card.tsx`, `components/leaves/leave-request-actions.tsx`, `components/leaves/leave-request-skeleton.tsx`, `components/shared/action-links.ts`, `lib/hr/leave-request.ts`, `lib/validators/leave-decision.ts`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты покрывают кнопки по статусу, текст правила дней, длину причины и время решения. Подсчёт `countLeaveDays` и пересечения не менялись.

## 2026-12-12 — Список отпусков и новая заявка

Собраны `/leaves` и `/leaves/new`. Описание «Requests that HR creates and decides», кнопка «New request». Фильтры: сотрудник, тип, статус, From, To. Поиск уходит на сервер и пишет в query только непустые значения. Неизвестный тип, статус или дата из адреса убираются. Таблица: Employee, Type, Dates, Days, Status, Created. «Days» — сохранённый снимок. Строка ведёт на `/leaves/{id}`. 10 строк, новые сверху. Пустая база: «No requests yet», «Create a request on behalf of an employee», «New request». Если фильтр ничего не нашёл, то же название, пояснение «Change the query or reset the filters» и кнопка «Reset filters».

Форма 720px: Employee только среди Active, Type, Start, End, Comment. Чужой `employeeId` в адресе не выбирается. Комментарий необязателен и подписан «Optional»; для Other подпись остаётся «Comment», поле обязательно, от 3 до 500 символов. Когда обе даты выбраны, рядом стоит «Working days: 7» или «Calendar days: 10» и слово «Estimate». Считает та же `countLeaveDays`, что позже запишет сервер. Эталон 2026-12-21 … 2026-12-30, ежегодный, с корпоративными днями 25 и 26 декабря — 7 дней. Верно заполненная форма пока ничего не сохраняет: активных сотрудников в базе нет.

Заявок ещё нет: `listLeaves` и `listActiveEmployees` возвращают пустые списки, пока нет схемы Prisma. Три корпоративных дня для подсчёта берутся из политики, пока нет таблицы Holiday. Новых переменных `.env` нет. Схема базы не менялась.

Файлы: `app/(app)/leaves/page.tsx`, `app/(app)/leaves/loading.tsx`, `app/(app)/leaves/new/page.tsx`, `app/(app)/leaves/new/loading.tsx`, `components/leaves/leave-filters.tsx`, `components/leaves/leave-table.tsx`, `components/leaves/leave-form.tsx`, `components/leaves/date-field.tsx`, `components/shared/pagination.tsx`, `lib/hr/policy.ts`, `lib/hr/leave-days.ts`, `lib/hr/leaves.ts`, `lib/hr/dates.ts`, `lib/validators/leave.ts`, `lib/validators/leave-list.ts`.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты покрывают шесть кейсов дней из раздела 16 ТЗ, подпись Estimate, query списка и порядок проверок формы. Пересечения заявок не менялись.

## 2026-12-12 — Очередь оформления

Собрана `/onboarding`. Описание «People who are not active yet». Список карточек, не таблица. Карточка: имя, должность и отдел, дата выхода, полоса «N of M required», две ближайшие незакрытые задачи. Ближайшие — с более ранним сроком, при равном сроке по порядку шаблона. `DONE` и `SKIPPED` в этот список не входят. Вся карточка ведёт на `/employees/{id}?tab=onboarding`. Сортировка: раньше дата выхода, затем фамилия и имя. Если незакрытых обязательных задач нет, бейдж «Ready to activate»; человек остаётся в очереди до подтверждения, открытая необязательная задача всё ещё видна. Просрочка — дата цветом warning и слово «Overdue». Пусто: «No open onboarding», «Every new employee is already Active», «Go to employees».

Записей ещё нет: `listOnboarding` возвращает пустой список, пока нет схемы Prisma. Страница ждёт запрос через `connection()`, чтобы «сегодня» для просрочки не застывало на дате сборки. Команды задач по-прежнему на карточке сотрудника и пока ничего не записывают.

Файлы: `app/(app)/onboarding/page.tsx`, `app/(app)/onboarding/loading.tsx`, `components/onboarding/onboarding-queue.tsx`, `lib/hr/onboarding.ts`, `lib/hr/onboarding.test.ts`, `components/employees/required-progress.tsx`, `components/employees/employee-onboarding.tsx`, `components/employees/employee-offboarding.tsx`. Новых переменных `.env` нет. Схема базы не менялась.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты покрывают состав очереди, сортировку, бейдж готовности и две ближайшие задачи. Правила дней отпуска и пересечений не менялись.

## 2026-12-12 — Карточка сотрудника

Собрана `/employees/[id]`. Вкладка живёт в query `?tab=profile|onboarding|leave|offboarding`, по умолчанию профиль, лишний query уходит редиректом. Шапка: имя, должность и отдел, `StatusBadge`, кнопки по статусу. «Onboarding tasks» открывает вкладку оформления. «New request» и «Start offboarding» ведут на формы с `employeeId`. «Go to offboarding» ведёт на процедуру.

Профиль: почта, телефон, зарплата в USD, дата выхода, дата увольнения если есть. Остаток текущего и следующего года в виде «12 of 20 available». «Adjust balance» у Active и Onboarding открывает диалог: год из уже открытых остатков, целое от −365 до 365 кроме нуля, комментарий 3–300. Отрицательный итог показывает «The balance would become negative after this adjustment.» Верная форма спрашивает «Save this adjustment?» и пока ничего не записывает.

Оформление: полоса «N of M required», список задач. Пока человек в Onboarding, у строки меню «Start», «Done», «Skip» по правилам перехода. У пропущенной необязательной задачи пункт «To do» возвращает её в To do: отдельного глагола в дизайне нет. После Active и Offboarding меню скрыто. Если обязательные задачи не закрыты, «Finish onboarding» неактивна и перечисляет их названия. Когда все закрыты, полоса accent и диалог «Finish onboarding?» / «Make active». Статус от диалога ещё не меняется.

Отпуска: таблица заявок или «No requests yet». «New request» только у Active. Увольнение: пустое пояснение и «Start offboarding» для Active и Onboarding, если нет открытой процедуры. Если процедура есть — дата, причина, бейдж, прогресс и ссылка.

Неизвестный id показывает «Record not found.». Записи ещё нет: `getEmployeeCard` возвращает пусто, пока нет схемы Prisma. Новых переменных `.env` нет. Схема базы не менялась.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты покрывают вкладку в query, кнопки шапки, остаток, завершение оформления, команды задач и корректировку. Правила дней отпуска и пересечений не менялись.

## 2026-12-12 — Формы сотрудника

Собраны `/employees/new` и `/employees/[id]/edit`. Карточка 720px: имя, фамилия, почта, телефон с «Optional», должность, отдел, зарплата с «USD per year», дата выхода в календаре. От 1024px поля в две колонки, ниже — в одну. «Cancel» ведёт на список. На создании кнопка «Create employee» и текст «Status after creation is Onboarding». На редактировании кнопка «Save changes», дата выхода меняется только в Onboarding. Неизвестный id показывает «Record not found.». Offboarding и Terminated сервер возвращает на карточку, форму не рисует.

Пустая и неверная форма показывает ошибку под полем: буквы имени, почта, телефон, должность, отдел из загруженного списка, зарплата больше 0 и не выше 10 000 000, не больше двух знаков, дата выхода в пределах года от сегодня. Записи ещё нет: отделов в базе нет, поэтому верно заполненная форма не создаёт карточку. Это сделает сервис сотрудников.

Файлы: `components/employees/employee-form.tsx`, `components/employees/employee-form-skeleton.tsx`, `components/ui/calendar.tsx`, `components/ui/popover.tsx`, страницы и `loading.tsx` создания и редактирования, `lib/validators/employee.ts`, `lib/hr/dates.ts`, `lib/hr/employees.ts`. Новый пакет: `react-day-picker` — его поставил CLI shadcn для календаря. `date-fns` в зависимостях проекта нет, даты считаются в `lib/hr/dates.ts`. Новых переменных `.env` нет. Схема базы не менялась.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты покрывают окно даты, поля формы и запрет редактирования Offboarding и Terminated. Правила дней отпуска, пересечений и статусов задач не менялись.

## 2026-12-12 — Список сотрудников

Собран экран `/employees`: описание и «New employee», форма поиска (имя, почта, должность), селекты отдела и статуса, кнопка «Search». Поиск уходит на сервер и пишет в query только непустые фильтры. Пустая база показывает «No employees yet», фильтр без строк — «No people found» и «Reset filters». Таблица готова: имя и почта, должность, отдел, статус с текстом, дата `YYYY-MM-DD`, зарплата в USD без копеек, если их нет. 10 строк на страницу, «Back» и «Next».

Строк в таблице нет: схемы Prisma и чтения из базы ещё нет, `listEmployees` возвращает пустой список. Селекты отделов заполнятся вместе с seed. Сессии ещё нет. Новых переменных `.env` нет. Схема базы не менялась.

`npm run lint`, `npm test` и `npm run build` прошли. Тесты покрывают query списка, диапазон страниц и формат зарплаты. Правила дней, пересечений и статусов не менялись.

## 2026-12-12 — Экран входа

Собрана страница `/login` вне оболочки: карточка 400px по центру, марка, «Sign in for HR», поля Email и Password, кнопка «Sign in» на всю ширину. Пустые и неверные поля показывают ошибку под полем. Ссылки на регистрацию нет.

Сессии ещё нет: верно заполненная форма не открывает панель и не показывает «Incorrect email or password.». Это сообщение встанет над кнопкой вместе с действием входа.

В текущем реестре shadcn нет компонента `form`, поэтому поля собраны на `field`, `label` и `card`. Новых переменных `.env` нет. Схема базы не менялась.

`npm run lint` и `npm run build` прошли. `npm test` не запускался: правила дней, пересечений и статусов не менялись.

## 2026-12-12 — Английский интерфейс

Язык экрана сменён на английский: `lang=en`, меню, шапка, описания разделов, ошибки сегмента и тексты, которые позже копируются на экраны. Подписи в `docs/Design.md` и сообщения раздела 14 ТЗ записаны по-английски. Ответы по кодовой базе остаются русскими. Новых переменных `.env` нет. Схема базы не менялась.

`npm run lint` и `npm run build` прошли.

## 2026-12-12 — Светлая тема и оболочка

Собрана светлая тема по `docs/Design.md`: Inter, `lang=ru`, токены в `app/globals.css`, блок `prefers-color-scheme: dark` удалён. Классы `dark:` из shadcn не включаются системной темой.

Оболочка группы `(app)`: sidebar 256px от 1024px, ниже — `Sheet` по кнопке «Меню», header с заголовком страницы, «Кира Соколова» и «Выйти». «Выйти» открывает `/login`. Сессии ещё нет. Календарь подсвечивается отдельно от «Отпуска».

Пустые маршруты раздела 6 ТЗ лежат в `app/(app)`. `/login` на корневом layout, без sidebar и header. У сегмента есть `loading.tsx`, `error.tsx` и `not-found.tsx`.

Новые пакеты: `@base-ui/react` и `cn` — их поставил CLI shadcn для компонентов оболочки. Новых переменных `.env` нет. Схема базы не менялась.

`npm run lint` и `npm run build` прошли. `npm test` не запускался: правила дней, пересечений и статусов не менялись.

## 2026-12-12 — План работ

Добавлен `docs/plan.md`: короткий порядок работ по ТЗ, сначала экраны, затем база и сервер. Код и переменные окружения не менялись.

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
