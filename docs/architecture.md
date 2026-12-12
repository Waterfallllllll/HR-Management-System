# Архитектура HR Management System

Карта системы: границы, модули, потоки запросов и модель данных. При работе с архитектурой агент сначала читает правило [`.cursor/rules/architecture.mdc`](../.cursor/rules/architecture.mdc) и следует ему. Нормативные правила, тексты ошибок, поля Prisma и сценарии — в [ТЗ](./TZ.md). Пакеты и запрет на лишние зависимости — в [tech-stack.md](./tech-stack.md). Визуальные токены, оболочка и тексты интерфейса — в [Design.md](./Design.md).

Если этот документ расходится с ТЗ в поведении или в полях базы, верен ТЗ. Схему здесь обновляют в том же изменении, что и раздел 12 ТЗ.

## 1. Контекст

Один процесс Next.js и одна база PostgreSQL. Пользователь один: HR-администратор. Сотрудники — карточки, не учётные записи. `User` с `Employee` не связан.

Система закрывает три процесса: оформление, отпуск, увольнение. Необратимый итог каждого подтверждает человек. Приложение не считает выплаты, не выпускает документы и не вызывает внешние кадровые системы. Единственный внешний вызов после записи — письмо через Resend. Без ключа операция HR всё равно сохраняется.

```mermaid
flowchart LR
  hr[HR в браузере]
  app[Next.js my-app]
  db[(PostgreSQL)]
  mail[Resend]
  hr --> app
  app --> db
  app -.-> mail
```

Пунктир к Resend означает необязательный шаг после коммита. Очереди, воркера и второго сервиса нет.

## 2. Решение

Монолит в каталоге `my-app`. App Router, Server Components, Server Actions и Route Handlers. Pages Router, `middleware.ts`, отдельный Express, tRPC и GraphQL не используются. Файл `proxy.ts` в корне `my-app` — преемник Middleware в Next.js 16.

Кэш `use cache` и клиентские кэши серверного состояния (React Query, SWR) не включаются: после мутации страница должна показать записанные данные. Инвалидация — точечный `revalidatePath`.

Локальный PostgreSQL 16 или новее. Docker и облачная привязка в состав решения не входят.

## 3. Модули

```mermaid
flowchart TB
  proxy[proxy.ts]
  pages[app страницы]
  actions[lib/actions]
  api[app/api GET]
  hr[lib/hr]
  auth[lib/auth]
  db[lib/db/prisma.ts]
  pg[(PostgreSQL)]
  proxy --> pages
  proxy --> actions
  proxy --> api
  pages --> hr
  actions --> auth
  actions --> hr
  api --> auth
  api --> hr
  hr --> db
  auth --> db
  db --> pg
```

| Слой | Ответственность | Чего здесь нет |
| --- | --- | --- |
| `proxy.ts` | Наличие и подпись cookie. Редирект на `/login` или 401 для `GET /api/*` | Проверка пользователя в базе и срока `exp` |
| `app/**/page.tsx` | Разбор query, вызов сервиса, передача props | Повторный подсчёт дней отпуска |
| `components/` | Разметка, вызов действий, состояние формы | Prisma и смена статуса |
| `lib/actions/` | Сессия, Zod, вызов сервиса, `revalidatePath`, `redirect` | Вторая копия проверки пересечения |
| `lib/hr/` | Правила, транзакции, журнал, очередь письма | `redirect`, toast, JSX |
| `app/api/` | Сессия, query, тот же сервис, JSON | Методы кроме `GET` и собственные правила |
| `lib/db/prisma.ts` | Один `PrismaClient` через адаптер `PrismaPg` | Второй клиент |

Чтение страницы идёт в `lib/hr` напрямую. Страница не вызывает собственный HTTP API. `GET /api/*` — тот же сервис для контракта и ручной проверки. Графики сеть не открывают: массив приходит props-ами с сервера.

### Каталог `lib/hr`

| Модуль | Роль |
| --- | --- |
| `policy.ts` | Числа политики Northwind: 20 дней, выходные, какие типы тратят остаток |
| `templates.ts` | Шаблоны задач оформления и увольнения. Правка файла не переписывает уже созданные строки |
| `dates.ts` | Календарные даты без сдвига часового пояса |
| `leave-days.ts` | Чистая `countLeaveDays`. Её же вызывает форма для подписи «Предварительно» |
| `employees.ts`, `onboarding.ts`, `leaves.ts`, `offboarding.ts` | Команды и транзакции трёх процессов |
| `dashboard.ts` | Агрегаты обзора |
| `audit.ts` | Строка журнала внутри транзакции изменения |
| `notifications.ts` | Запись `Notification` в транзакции и отправка после коммита |
| `errors.ts` | Коды и английские сообщения раздела 14 ТЗ |

Схемы Zod лежат в `lib/validators/`. Русские подписи enum — в `lib/labels.ts`.

### Дерево интерфейса

Группа `(app)` в URL не входит. `/login` стоит на корневом layout без оболочки.

```
app/
  layout.tsx                 Inter, lang=en
  globals.css                светлая тема, токены
  login/page.tsx
  (app)/layout.tsx           sidebar, header
  (app)/loading.tsx
  (app)/error.tsx
  (app)/not-found.tsx
  (app)/**/page.tsx          маршруты раздела 6 ТЗ
components/
  ui/                        shadcn
  layout/                    оболочка
  employees|onboarding|leaves|offboarding|dashboard/
  shared/                    бейдж, пустое состояние, пагинация, шапка страницы
```

Серверные страницы отдают данные. Клиентскими остаются формы, графики Recharts и сетка календаря. Состояние формы — React Hook Form. Стили — токены [Design.md](./Design.md) и Tailwind 4 в `globals.css`, без отдельного `tailwind.config.js`, пока его не создаст CLI shadcn.

## 4. Потоки

### Вход

Публичный путь один: `/login`. Статика Next и `public` в matcher не входят.

```mermaid
sequenceDiagram
  participant B as Браузер
  participant P as proxy.ts
  participant A as login action
  participant S as session
  B->>P: POST /login
  P->>A: путь публичный
  A->>S: scrypt и timingSafeEqual
  S-->>B: cookie hr_session и переход на /
```

Успех открывает `/` или относительный путь из query `next`, если он начинается с `/` и не содержит `//`. Иначе `/`. Живая сессия на `/login` возвращает на `/`.

Cookie: HttpOnly, SameSite=Lax, Path=/, 7 дней, Secure при `NODE_ENV=production`. Значение — `<payload>.<signature>`, payload — base64url JSON `{ userId, exp }`, подпись — HMAC-SHA256 ключом `SESSION_SECRET`. Пароль в базе — строка `scrypt$16384$8$1$<saltHex>$<hashHex>`.

`proxy.ts` смотрит только на наличие и подпись cookie. Истёкший `exp` и отсутствие пользователя в базе отсекает `current-user` в действии и в route handler. Код `403` не используется: второй роли нет.

### Чтение

Server Component вызывает сервис. Список фильтруется query-параметрами страницы. Route Handler, если его вызвали отдельно, проверяет сессию и возвращает `{ data, meta? }` либо `{ error }`. `meta` есть только у списков. `params` в обработчике — `Promise`.

Без сессии страница уходит на `/login`, `GET /api/*` отвечает 401 и кодом `UNAUTHORIZED`.

### Запись

Мутация из интерфейса — только Server Action. Файл начинается с `"use server"`. Аргумент заново проходит Zod. Результат:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; fieldErrors?: Record<string, string[]> } };
```

Бизнес-отказ — `ok: false`. Исключение остаётся для неожиданной поломки, её показывает `error.tsx`. REST-запись не делается, чтобы формы и API не разъехались.

```mermaid
sequenceDiagram
  participant B as Браузер
  participant A as Server Action
  participant H as lib/hr
  participant D as PostgreSQL
  participant R as Resend
  A->>A: current-user и Zod
  A->>H: команда
  H->>D: транзакция, данные, AuditLog, Notification PENDING
  D-->>H: commit
  H->>R: отправка, если событие письма
  H->>D: SENT, FAILED или SKIPPED
  A->>A: revalidatePath, затем redirect
  A-->>B: ok или страница результата
```

Исключение Resend наружу не пробрасывается. Пустой `RESEND_API_KEY` ставит `SKIPPED`. Уже показанный toast успеха из-за этого не откатывается.

`redirect` после создания сотрудника ведёт на карточку, после заявки — на заявку, после процедуры — на процедуру.

| Действие | Пути `revalidatePath` |
| --- | --- |
| Создание сотрудника | `/`, `/employees`, `/onboarding`, `/audit` |
| Профиль, остаток, задачи оформления, активация | `/`, `/employees`, `/employees/{id}`, `/onboarding`, `/audit` |
| Заявка и решение по ней | `/`, `/leaves`, `/leaves/{id}`, `/leaves/calendar`, `/employees/{id}`, `/audit` |
| Процедура и её задачи | `/`, `/offboarding`, `/offboarding/{id}`, `/employees`, `/employees/{id}`, `/audit` |

## 5. Транзакционные границы

Журнал пишется в той же транзакции, что и изменение. Частичное сохранение карточки без задач недопустимо. Удаления нет: связи на сотрудника и пользователя — `onDelete: Restrict`.

| Команда | В одной транзакции | После коммита |
| --- | --- | --- |
| Создать сотрудника | `ONBOARDING`, 6 задач шаблона, остаток 20 дней на год выхода, журнал | Письма нет |
| Завершить оформление | Статус `ACTIVE`, журнал, `Notification` `PENDING` | Письмо активации |
| Создать заявку | `PENDING`, снимок `countedDays`, журнал | Письма нет |
| Одобрить | Повтор проверки, для `ANNUAL` рост `usedDays`, `APPROVED`, журнал, `Notification` | Письмо |
| Отклонить | `REJECTED`, причина, журнал, `Notification`. Остаток не меняется | Письмо |
| Отменить одобренный отпуск | Возврат `countedDays` для `ANNUAL`, `CANCELLED`, журнал | Письма нет |
| Начать увольнение | Процедура `IN_PROGRESS`, прежний статус, сотрудник `OFFBOARDING`, 6 задач, журнал | Письма нет. Будущие одобренные отпуска не отменяются |
| Завершить увольнение | `TERMINATED`, дата, процедура `COMPLETED`, открытые `PENDING` этого сотрудника становятся `CANCELLED`, журнал, `Notification` | Письмо. Одобренные отпуска и дни не трогаются. Внешних систем нет |
| Отменить процедуру | Прежний статус сотрудника, незакрытые задачи `CANCELLED`, уже `DONE` остаются, процедура `CANCELLED`, журнал | Письма нет |

Доступные дни в базе не хранятся: `entitledDays + adjustmentDays - usedDays`. Один открытый offboarding на сотрудника уникальным индексом не гарантируется. Это проверка транзакции создания: частичный уникальный индекс через raw SQL в MVP не вводится.

Статус сотрудника полем формы не меняется. `TERMINATED` обратно не переводится.

```mermaid
stateDiagram-v2
  [*] --> ONBOARDING: карточка создана
  ONBOARDING --> ACTIVE: HR подтвердил завершение оформления
  ONBOARDING --> OFFBOARDING: HR начал увольнение
  ACTIVE --> OFFBOARDING: HR начал увольнение
  OFFBOARDING --> ACTIVE: отмена, прежний статус был ACTIVE
  OFFBOARDING --> ONBOARDING: отмена, прежний статус был ONBOARDING
  OFFBOARDING --> TERMINATED: HR подтвердил завершение
```

Подсчёт дней, пересечение и переходы статусов — чистые функции с модульными тестами. UI этими тестами не покрывается. Полный порядок проверок заявки — раздел 8 ТЗ.

## 6. Модель данных

Идентификаторы — `cuid`. Зарплата — `Decimal(12, 2)`. Даты отпуска, выхода, увольнения и срока задачи — `DateTime @db.Date`. Время событий — `DateTime @db.Timestamptz(3)`. В интерфейсе и API календарная дата — строка `YYYY-MM-DD`. Доступные дни отдельным полем не хранятся.

Нормативный список полей, индексов и enum — раздел 12 ТЗ. Ниже — состав, без которого нельзя собрать границы модулей.

```mermaid
erDiagram
  Department ||--o{ Employee : employs
  Employee ||--o{ LeaveBalance : has
  Employee ||--o{ LeaveRequest : files
  Employee ||--o{ OnboardingTask : onboarding
  Employee ||--o{ OffboardingRecord : offboarding
  Employee ||--o{ Notification : notified
  OffboardingRecord ||--|{ OffboardingTask : tasks
  User ||--o{ AuditLog : writes
  User ||--o{ LeaveRequest : decides
  User ||--o{ OffboardingRecord : starts
  User ||--o{ OnboardingTask : completes
  User ||--o{ OffboardingTask : completes
  Holiday
```

| Модель | Смысл | Уникальность и связь |
| --- | --- | --- |
| `User` | Учётная запись HR | `email`. Роль только `ADMIN` |
| `Department` | Справочник отделов | `name`, `code` |
| `Employee` | Карточка человека | `email` в нижнем регистре. Статус, отдел, дата выхода |
| `LeaveBalance` | Остаток типа отпуска за год | `(employeeId, year, leaveType)` |
| `LeaveRequest` | Заявка со снимком `countedDays` | Сотрудник и, при решении, `User` |
| `OnboardingTask` | Копия шаблона оформления | `(employeeId, templateKey)` |
| `OffboardingRecord` | Процедура и прежний статус сотрудника | Сотрудник и инициатор |
| `OffboardingTask` | Копия шаблона увольнения | `(offboardingId, templateKey)` |
| `Holiday` | Корпоративный нерабочий день | `date`. Экрана редактирования нет |
| `Notification` | Письмо и итог отправки | Сотрудник необязателен |
| `AuditLog` | Кто и что изменил | Автор — `User`. `metadata` — JSON |

Индексы списков: статус и фамилия сотрудника, статус и даты заявки, статус и дата увольнения, время журнала, статус письма. Каскадного удаления нет.

Seed идемпотентен на пустой базе через `prisma migrate reset` и на демо-базе пересоздаёт набор. Инвариант после seed: `usedDays` за год равен сумме `countedDays` одобренных ежегодных заявок этого сотрудника за этот год. Исторические строки seed вставляет готовыми и сервисы не вызывает. На боевой базе reset не запускают.

## 7. Поверхность входа

| Назначение | Куда |
| --- | --- |
| Страница | Server Component → `lib/hr` |
| Мутация из UI | Server Action в `lib/actions/` |
| JSON | `GET` в `app/api/**/route.ts` |

Действия: `login`, `logout`, `createEmployee`, `updateEmployee`, `adjustLeaveBalance`, `updateOnboardingTask`, `completeOnboarding`, `createLeaveRequest`, `approveLeaveRequest`, `rejectLeaveRequest`, `cancelLeaveRequest`, `createOffboarding`, `updateOffboardingTask`, `completeOffboarding`, `cancelOffboarding`.

Чтение: `/api/dashboard`, `/api/departments`, `/api/employees`, `/api/employees/:id`, `/api/onboarding`, `/api/leaves`, `/api/leaves/:id`, `/api/leaves/calendar`, `/api/offboarding`, `/api/offboarding/:id`, `/api/audit`, `/api/holidays`. Другие методы на этих URL не объявляются.

Коды ошибок и английские `message` — таблица раздела 14 ТЗ. Паролей и хешей в JSON нет.

## 8. Интерфейс как граница

Оболочка, маршруты меню и четыре состояния экрана заданы в [Design.md](./Design.md). Архитектурно важно следующее.

- Тема одна, светлая. Токены живут в YAML `Design.md` и в `app/globals.css`.
- Загрузка сегмента `(app)` — `loading.tsx` и скелет той же сетки. Ошибка сегмента — `error.tsx` без сырого текста исключения. Несуществующий id — `not-found`.
- Необратимые команды открывают `AlertDialog` в клиентском компоненте и вызывают действие только после подтверждения.
- Поиск списков меняет query отправкой формы. Живого фильтра на каждый символ нет.
- Календарь месяца берёт данные сервиса по `?month=YYYY-MM`, а не фильтрует полный список заявок в браузере.
- Ниже 1024px sidebar заменяется на `Sheet` с тем же составом пунктов.

## 9. Конфигурация

Секреты только в `.env`. В репозитории коммитится `.env.example`.

| Переменная | Роль |
| --- | --- |
| `DATABASE_URL` | PostgreSQL |
| `SESSION_SECRET` | HMAC, не короче 32 символов |
| `DEMO_HR_EMAIL` | Почта единственного пользователя |
| `DEMO_HR_PASSWORD` | Пароль демо-входа. В исходники не вписывается. Seed без неё падает |
| `RESEND_API_KEY` | Пустое значение — штатный `SKIPPED` |
| `HR_FROM_EMAIL` | Адрес отправителя |

В логи приложения не попадают пароль, cookie и ключ Resend. Журнал аудита может хранить прежнюю и новую зарплату и статусы.

## 10. Что сознательно не строится

Второй процесс, брокер, повторная отправка `FAILED` отдельной кнопкой, личный кабинет сотрудника, матрица прав, редактор шаблонов и праздников в UI, файлы, PDF, интеграции доступов, тёмная тема, ограничение частоты запросов, e2e-раннер. `FAILED` остаётся строкой в `Notification`.

Проверка правил — Vitest (`npm test`) на `leave-days`, `overlap` и `status`. Приёмка экранов — ручные TC-01 … TC-18 из раздела 16 ТЗ.
